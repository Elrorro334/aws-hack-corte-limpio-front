import "server-only";
import { randomUUID } from "node:crypto";
import type { components } from "@/shared/infrastructure/api/tipos";
import { obtenerConfigBackend } from "@/shared/infrastructure/config";
import type { SesionUsuario } from "../auth/sesion";

export type ErrorBackendDto = components["schemas"]["Error"];
export type CotizacionBackendDto = components["schemas"]["Cotizacion"];
export type ResumenCotizacionBackendDto = components["schemas"]["ResumenCotizacion"];
export type ListaCotizacionesBackendDto = components["schemas"]["ListaCotizaciones"];
export type CatalogoBackendDto = components["schemas"]["Catalogo"];
export type GenerarBorradorBackendDto = components["schemas"]["GenerarBorradorSolicitud"];
export type ActualizarPartidasBackendDto = components["schemas"]["ActualizarPartidasSolicitud"];
export type CambiarArchivoBackendDto = components["schemas"]["CambiarArchivoSolicitud"];
export type ResultadoBusquedaBackendDto = components["schemas"]["ResultadoBusqueda"];
export type ResumenCotizacionesBackendDto = components["schemas"]["ResumenCotizaciones"];

export interface RespuestaBackend<T> {
  status: number;
  datos: T | ErrorBackendDto;
  retryAfter?: string;
}

export interface PeticionBackend {
  ruta: string;
  metodo: "GET" | "POST" | "PUT" | "DELETE";
  sesion: SesionUsuario;
  cuerpo?: unknown;
  idempotencyKey?: string;
  timeoutMs?: number;
}

export async function llamarBackend<T>({
  ruta,
  metodo,
  sesion,
  cuerpo,
  idempotencyKey,
  timeoutMs = 19_000,
}: PeticionBackend): Promise<RespuestaBackend<T>> {
  const { apiBaseUrl } = obtenerConfigBackend();
  const solicitudId = randomUUID();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Request-Id": solicitudId,
  };

  if (sesion.modo === "cognito" && sesion.accessToken) {
    headers.Authorization = `Bearer ${sesion.accessToken}`;
  }

  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  if (cuerpo !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), timeoutMs);

  try {
    const respuesta = await fetch(`${apiBaseUrl}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      signal: controlador.signal,
      cache: "no-store",
    });

    const retryAfter = respuesta.headers.get("Retry-After") ?? undefined;
    if (respuesta.status === 204) {
      return { status: 204, datos: undefined as unknown as T, retryAfter };
    }
    try {
      const json = (await respuesta.json()) as T | ErrorBackendDto;
      return { status: respuesta.status, datos: json, retryAfter };
    } catch {
      return {
        status: respuesta.status,
        datos: {
          codigo: "ERROR_INTERNO",
          mensaje: "El servidor devolvió una respuesta inesperada.",
          solicitudId,
        },
        retryAfter,
      };
    }
  } catch (error) {
    const esTimeout = error instanceof Error && error.name === "AbortError";
    return {
      status: 503,
      datos: {
        codigo: "COPILOTO_NO_DISPONIBLE",
        mensaje: esTimeout
          ? "El servicio tardó demasiado en responder. Intenta de nuevo."
          : "No fue posible conectar con el servicio de cotizaciones.",
        solicitudId,
      },
    };
  } finally {
    clearTimeout(timer);
  }
}
