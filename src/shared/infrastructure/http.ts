import {
  exito,
  fallo,
  type CodigoError,
  type ErrorAplicacion,
  type PendienteCompartir,
  type Result,
} from "@/shared/core/result";

export const TIMEOUT_DEFECTO_MS = 20_000;

const CODIGOS_VALIDOS = new Set<CodigoError>([
  "DESCRIPCION_INVALIDA",
  "PARTIDAS_INVALIDAS",
  "PARAMETROS_INVALIDOS",
  "CATEGORIA_NO_PERMITIDA",
  "MATERIAL_DUPLICADO",
  "LIMITE_MATERIALES",
  "MATERIAL_NO_ENCONTRADO",
  "CATALOGO_NO_DISPONIBLE",
  "COTIZACION_NO_ENCONTRADA",
  "COTIZACION_NO_EDITABLE",
  "COPILOTO_NO_DISPONIBLE",
  "CONTENIDO_NO_PERMITIDO",
  "NO_AUTENTICADO",
  "LIMITE_EXCEDIDO",
  "IDEMPOTENCIA_EN_CONFLICTO",
  "PERFIL_NO_ENCONTRADO",
  "ENLACE_NO_ENCONTRADO",
  "ENLACE_NO_DISPONIBLE",
  "COTIZACION_INCOMPLETA",
  "COTIZACION_ARCHIVADA",
  "COTIZACION_EN_CONFLICTO",
  "COTIZACION_DEMASIADO_GRANDE",
  "IMAGEN_INVALIDA",
  "CONVERSACION_LLENA",
  "REAUTENTICACION_REQUERIDA",
  "CODIGO_INCORRECTO",
  "ERROR_INTERNO",
]);

function codigoPorEstado(status: number): CodigoError {
  if (status === 401) return "NO_AUTENTICADO";
  if (status === 404) return "COTIZACION_NO_ENCONTRADA";
  if (status === 409) return "COTIZACION_NO_EDITABLE";
  if (status === 422) return "CONTENIDO_NO_PERMITIDO";
  if (status === 429) return "LIMITE_EXCEDIDO";
  if (status === 503) return "COPILOTO_NO_DISPONIBLE";
  if (status === 400) return "DESCRIPCION_INVALIDA";
  return "ERROR_INTERNO";
}

function leerRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const segundos = Number.parseInt(header, 10);
  return Number.isFinite(segundos) && segundos > 0 ? segundos : undefined;
}

function mensajePorEstado(status: number): string {
  if (status === 401) return "Inicia sesión para continuar.";
  if (status === 404) return "No existe una cotización con ese identificador.";
  if (status === 422) return "La descripción contiene contenido no permitido.";
  if (status === 429) return "Se alcanzó el límite de solicitudes. Intenta más tarde.";
  if (status === 503) return "El copiloto no está disponible en este momento. Intenta de nuevo.";
  return "Ocurrió un error al comunicarse con el servidor.";
}

async function parsearError(respuesta: Response): Promise<ErrorAplicacion> {
  const retryAfterHeader = leerRetryAfter(respuesta.headers.get("Retry-After"));
  const reintentarEnSegundos =
    respuesta.status === 429 ? (retryAfterHeader ?? 5) : retryAfterHeader;
  const fallbackMensaje = mensajePorEstado(respuesta.status);
  try {
    const cuerpo = (await respuesta.json()) as Partial<ErrorAplicacion>;
    const codigo =
      cuerpo.codigo && CODIGOS_VALIDOS.has(cuerpo.codigo)
        ? cuerpo.codigo
        : codigoPorEstado(respuesta.status);
    const mensaje =
      typeof cuerpo.mensaje === "string" && cuerpo.mensaje.trim().length > 0
        ? cuerpo.mensaje
        : fallbackMensaje;

    const pendientes = Array.isArray(cuerpo.pendientes)
      ? (cuerpo.pendientes as PendienteCompartir[])
      : undefined;

    return {
      codigo,
      mensaje,
      solicitudId: typeof cuerpo.solicitudId === "string" ? cuerpo.solicitudId : undefined,
      reintentarEnSegundos,
      ...(pendientes ? { pendientes } : {}),
    };
  } catch {
    return {
      codigo: codigoPorEstado(respuesta.status),
      mensaje: fallbackMensaje,
      reintentarEnSegundos,
    };
  }
}

export async function ejecutarFetchJson<T>(
  url: string,
  init: RequestInit,
  timeoutMs = TIMEOUT_DEFECTO_MS,
): Promise<Result<T>> {
  const senalExterna = init.signal;
  if (senalExterna?.aborted) {
    return fallo({
      codigo: "SOLICITUD_CANCELADA",
      mensaje: "Solicitud cancelada.",
    });
  }

  const controlador = new AbortController();
  const alAbortarExterno = () => controlador.abort();
  senalExterna?.addEventListener("abort", alAbortarExterno, { once: true });
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);

  try {
    const respuesta = await fetch(url, {
      ...init,
      signal: controlador.signal,
    });

    if (!respuesta.ok) {
      return fallo(await parsearError(respuesta));
    }

    if (respuesta.status === 204) {
      return exito(undefined as T);
    }

    const datos = (await respuesta.json()) as T;
    return exito(datos);
  } catch (error) {
    if (senalExterna?.aborted) {
      return fallo({
        codigo: "SOLICITUD_CANCELADA",
        mensaje: "Solicitud cancelada.",
      });
    }

    if (error instanceof Error && error.name === "AbortError") {
      return fallo({
        codigo: "TIEMPO_AGOTADO",
        mensaje: "La solicitud tardó más de 20 segundos. Puedes reintentar sin perder tu texto.",
      });
    }

    return fallo({
      codigo: "RED_NO_DISPONIBLE",
      mensaje: "No se pudo conectar con el servidor. Verifica tu conexión e intenta de nuevo.",
    });
  } finally {
    clearTimeout(temporizador);
    senalExterna?.removeEventListener("abort", alAbortarExterno);
  }
}
