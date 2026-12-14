import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { renovarTokensCognito } from "../auth/cognito";
import {
  borrarCookiesSesion,
  escribirCookieSesion,
  leerSesion,
  type SesionUsuario,
} from "../auth/sesion";
import { validarOrigenMutacion } from "../seguridad/origen";
import { llamarBackend, type PeticionBackend, type RespuestaBackend } from "./clienteBackend";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

export function verificarAccesoBff(
  request: NextRequest,
  esMutacion: boolean,
): { ok: true; sesion: SesionUsuario } | { ok: false; respuesta: NextResponse } {
  const authConfig = obtenerConfigAuth();

  if (esMutacion && !validarOrigenMutacion(request, authConfig.appBaseUrl)) {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: "NO_AUTENTICADO", mensaje: "Origen de solicitud no permitido." },
        { status: 403, headers: HEADERS_SIN_CACHE },
      ),
    };
  }

  const sesion = leerSesion(request);
  if (!sesion) {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión para continuar." },
        { status: 401, headers: HEADERS_SIN_CACHE },
      ),
    };
  }

  return { ok: true, sesion };
}

export const MAX_CUERPO_BYTES = 16 * 1024;
export const MAX_CUERPO_ARCHIVO_BYTES = 1024;
export const MAX_CUERPO_BUSQUEDA_BYTES = 2048;
export const MAX_CUERPO_CATALOGO_BYTES = 2048;

export async function leerJsonConLimite<T>(
  request: NextRequest,
  codigoError: "DESCRIPCION_INVALIDA" | "PARTIDAS_INVALIDAS" | "PARAMETROS_INVALIDOS",
  maxBytes = MAX_CUERPO_BYTES,
): Promise<{ ok: true; datos: T } | { ok: false; respuesta: NextResponse }> {
  const etiquetaLimite = `${Math.round(maxBytes / 1024)} KB`;
  const contentLength = Number.parseInt(request.headers.get("content-length") ?? "", 10);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: codigoError, mensaje: `La solicitud excede el límite permitido de ${etiquetaLimite}.` },
        { status: 400, headers: HEADERS_SIN_CACHE },
      ),
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: codigoError, mensaje: "El cuerpo de la solicitud no es JSON válido." },
        { status: 400, headers: HEADERS_SIN_CACHE },
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: codigoError, mensaje: `La solicitud excede el límite permitido de ${etiquetaLimite}.` },
        { status: 400, headers: HEADERS_SIN_CACHE },
      ),
    };
  }

  try {
    return { ok: true, datos: JSON.parse(rawText) as T };
  } catch {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: codigoError, mensaje: "El cuerpo de la solicitud no es JSON válido." },
        { status: 400, headers: HEADERS_SIN_CACHE },
      ),
    };
  }
}

export function respuestaSinCache<T>(resultado: RespuestaBackend<T>): NextResponse {
  const headers = new Headers();
  headers.set("Cache-Control", "private, no-store");
  if (resultado.retryAfter) {
    headers.set("Retry-After", resultado.retryAfter);
  }
  if (resultado.status === 204) {
    return new NextResponse(null, { status: 204, headers });
  }
  return NextResponse.json(resultado.datos, { status: resultado.status, headers });
}

export async function llamarBackendConRenovacion<T>(
  peticion: PeticionBackend,
): Promise<{
  resultado: RespuestaBackend<T>;
  sesionRenovada: SesionUsuario | null;
  limpiarSesion: boolean;
}> {
  const primero = await llamarBackend<T>(peticion);
  if (primero.status !== 401) {
    return { resultado: primero, sesionRenovada: null, limpiarSesion: false };
  }

  if (peticion.sesion.modo === "cognito" && peticion.sesion.refreshToken) {
    const authConfig = obtenerConfigAuth();
    if (authConfig.modo === "cognito") {
      const nuevos = await renovarTokensCognito(authConfig, peticion.sesion.refreshToken);
      if (nuevos) {
        const sesionRenovada: SesionUsuario = {
          accessToken: nuevos.accessToken,
          refreshToken: nuevos.refreshToken,
          expiresAt: Date.now() + nuevos.expiresIn * 1000,
          modo: "cognito",
        };
        const reintento = await llamarBackend<T>({ ...peticion, sesion: sesionRenovada });
        return { resultado: reintento, sesionRenovada, limpiarSesion: false };
      }
    }
  }

  return {
    resultado: primero,
    sesionRenovada: null,
    limpiarSesion: peticion.sesion.modo === "cognito",
  };
}

export async function responderConRenovacion<T>(
  request: NextRequest,
  peticion: PeticionBackend,
): Promise<NextResponse> {
  const { resultado, sesionRenovada, limpiarSesion } = await llamarBackendConRenovacion<T>(peticion);
  const res = respuestaSinCache(resultado);
  if (sesionRenovada) {
    const authConfig = obtenerConfigAuth();
    escribirCookieSesion(res, request, sesionRenovada, authConfig.sessionSecret);
  } else if (limpiarSesion) {
    borrarCookiesSesion(res, request, false);
  }
  return res;
}
