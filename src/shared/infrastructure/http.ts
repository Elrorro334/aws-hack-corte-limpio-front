import { exito, fallo, type CodigoError, type ErrorAplicacion, type Result } from "@/shared/core/result";

export const TIMEOUT_DEFECTO_MS = 20_000;

const CODIGOS_VALIDOS = new Set<CodigoError>([
  "DESCRIPCION_INVALIDA",
  "PARTIDAS_INVALIDAS",
  "COTIZACION_NO_ENCONTRADA",
  "COTIZACION_NO_EDITABLE",
  "COPILOTO_NO_DISPONIBLE",
  "CONTENIDO_NO_PERMITIDO",
  "NO_AUTENTICADO",
  "LIMITE_EXCEDIDO",
  "IDEMPOTENCIA_EN_CONFLICTO",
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

async function parsearError(respuesta: Response): Promise<ErrorAplicacion> {
  const reintentarEnSegundos = leerRetryAfter(respuesta.headers.get("Retry-After"));
  try {
    const cuerpo = (await respuesta.json()) as Partial<ErrorAplicacion>;
    const codigo =
      cuerpo.codigo && CODIGOS_VALIDOS.has(cuerpo.codigo)
        ? cuerpo.codigo
        : codigoPorEstado(respuesta.status);
    const mensaje =
      typeof cuerpo.mensaje === "string" && cuerpo.mensaje.trim().length > 0
        ? cuerpo.mensaje
        : "Ocurrió un error al comunicarse con el servidor.";

    return {
      codigo,
      mensaje,
      solicitudId: typeof cuerpo.solicitudId === "string" ? cuerpo.solicitudId : undefined,
      reintentarEnSegundos,
    };
  } catch {
    return {
      codigo: codigoPorEstado(respuesta.status),
      mensaje: "Ocurrió un error al comunicarse con el servidor.",
      reintentarEnSegundos,
    };
  }
}

export async function ejecutarFetchJson<T>(
  url: string,
  init: RequestInit,
  timeoutMs = TIMEOUT_DEFECTO_MS,
): Promise<Result<T>> {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);

  try {
    const respuesta = await fetch(url, {
      ...init,
      signal: controlador.signal,
    });

    if (!respuesta.ok) {
      return fallo(await parsearError(respuesta));
    }

    const datos = (await respuesta.json()) as T;
    return exito(datos);
  } catch (error) {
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
  }
}
