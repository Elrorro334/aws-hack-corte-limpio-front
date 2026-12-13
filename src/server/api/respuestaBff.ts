import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { leerSesion, type SesionUsuario } from "../auth/sesion";
import { validarOrigenMutacion } from "../seguridad/origen";
import type { RespuestaBackend } from "./clienteBackend";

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
        { status: 403 },
      ),
    };
  }

  const sesion = leerSesion(request);
  if (!sesion) {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión para continuar." },
        { status: 401 },
      ),
    };
  }

  return { ok: true, sesion };
}

export const MAX_CUERPO_BYTES = 16 * 1024;

export async function leerJsonConLimite<T>(
  request: NextRequest,
  codigoError: "DESCRIPCION_INVALIDA" | "PARTIDAS_INVALIDAS",
): Promise<{ ok: true; datos: T } | { ok: false; respuesta: NextResponse }> {
  const headers = { "Cache-Control": "private, no-store" };
  const contentLength = Number.parseInt(request.headers.get("content-length") ?? "", 10);
  if (Number.isFinite(contentLength) && contentLength > MAX_CUERPO_BYTES) {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: codigoError, mensaje: "La solicitud excede el límite permitido de 16 KB." },
        { status: 400, headers },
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
        { status: 400, headers },
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_CUERPO_BYTES) {
    return {
      ok: false,
      respuesta: NextResponse.json(
        { codigo: codigoError, mensaje: "La solicitud excede el límite permitido de 16 KB." },
        { status: 400, headers },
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
        { status: 400, headers },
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
  return NextResponse.json(resultado.datos, { status: resultado.status, headers });
}
