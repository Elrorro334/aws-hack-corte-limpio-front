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

export function respuestaSinCache<T>(resultado: RespuestaBackend<T>): NextResponse {
  const headers = new Headers();
  headers.set("Cache-Control", "private, no-store");
  if (resultado.retryAfter) {
    headers.set("Retry-After", resultado.retryAfter);
  }
  return NextResponse.json(resultado.datos, { status: resultado.status, headers });
}
