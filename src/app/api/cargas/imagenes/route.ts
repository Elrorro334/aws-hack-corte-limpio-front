import { NextResponse, type NextRequest } from "next/server";
import {
  borrarCookiesSesion,
  escribirCookieSesion,
} from "@/server/auth/sesion";
import {
  llamarBackendConRenovacion,
  respuestaSinCache,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import { TIMEOUT_CARGA_S3_MS } from "@/server/conversacion/esquemas";
import {
  MAX_BYTES_IMAGEN,
  MAX_CONTENT_LENGTH_CARGA,
  esFormatoImagenPermitido,
  firmaImagen,
} from "@/shared/core/firmaImagen";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

interface CargaFirmadaBackend {
  readonly id: string;
  readonly url: string;
  readonly campos: Record<string, string>;
  readonly expiraEn: string;
}

interface RespuestaCargasBackend {
  readonly cargas: readonly CargaFirmadaBackend[];
}

function errorImagen(mensaje: string): NextResponse {
  return NextResponse.json(
    { codigo: "IMAGEN_INVALIDA", mensaje },
    { status: 400, headers: HEADERS_SIN_CACHE },
  );
}

export async function POST(request: NextRequest) {
  if (!request.headers.get("origin")) {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "Origen de solicitud no permitido." },
      { status: 403, headers: HEADERS_SIN_CACHE },
    );
  }

  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const contentLength = Number.parseInt(request.headers.get("content-length") ?? "", 10);
  if (Number.isFinite(contentLength) && contentLength > MAX_CONTENT_LENGTH_CARGA) {
    return errorImagen("La imagen excede el tamaño máximo permitido (1.5 MB).");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorImagen("La solicitud debe enviarse como multipart/form-data con una imagen.");
  }

  const archivos: File[] = [];
  for (const valor of formData.values()) {
    if (valor instanceof File) {
      archivos.push(valor);
    }
  }

  if (archivos.length !== 1) {
    return errorImagen("Envía exactamente una imagen por solicitud.");
  }

  const archivo = archivos[0];
  if (!esFormatoImagenPermitido(archivo.type)) {
    return errorImagen("Solo se permiten imágenes JPEG, PNG o WebP.");
  }

  if (archivo.size < 1 || archivo.size > MAX_BYTES_IMAGEN) {
    return errorImagen("La imagen debe pesar entre 1 byte y 1.5 MB.");
  }

  const bytes = new Uint8Array(await archivo.arrayBuffer());
  if (bytes.byteLength < 1 || bytes.byteLength > MAX_BYTES_IMAGEN) {
    return errorImagen("La imagen debe pesar entre 1 byte y 1.5 MB.");
  }

  const firmaDetectada = firmaImagen(bytes);
  if (firmaDetectada !== archivo.type) {
    return errorImagen("El archivo no corresponde a una imagen válida del formato declarado.");
  }

  const { resultado, sesionRenovada, limpiarSesion } =
    await llamarBackendConRenovacion<RespuestaCargasBackend>({
      ruta: "/v1/cargas/imagenes",
      metodo: "POST",
      sesion: acceso.sesion,
      cuerpo: {
        imagenes: [{ tipo: archivo.type, bytes: bytes.byteLength }],
      },
    });

  if (resultado.status !== 201) {
    const resError = respuestaSinCache(resultado);
    if (sesionRenovada) {
      const authConfig = obtenerConfigAuth();
      escribirCookieSesion(resError, request, sesionRenovada, authConfig.sessionSecret);
    } else if (limpiarSesion) {
      borrarCookiesSesion(resError, request, false);
    }
    return resError;
  }

  const datosFirma = resultado.datos as RespuestaCargasBackend;
  const firma = datosFirma.cargas?.[0];
  if (!firma?.id || !firma?.url || !firma?.campos) {
    return NextResponse.json(
      {
        codigo: "COPILOTO_NO_DISPONIBLE",
        mensaje: "No pudimos preparar la subida de la imagen. Intenta de nuevo.",
      },
      { status: 503, headers: HEADERS_SIN_CACHE },
    );
  }

  // NFR-008-03: campos en el orden recibido y archivo al final; timeout 15 s
  const formS3 = new FormData();
  for (const [clave, valor] of Object.entries(firma.campos)) {
    formS3.append(clave, valor);
  }
  formS3.append("file", new Blob([bytes], { type: archivo.type }), "imagen");

  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), TIMEOUT_CARGA_S3_MS);

  try {
    const resS3 = await fetch(firma.url, {
      method: "POST",
      body: formS3,
      signal: controlador.signal,
      cache: "no-store",
    });

    if (resS3.status !== 204) {
      return NextResponse.json(
        {
          codigo: "COPILOTO_NO_DISPONIBLE",
          mensaje: "No pudimos guardar la imagen. Intenta de nuevo.",
        },
        { status: 502, headers: HEADERS_SIN_CACHE },
      );
    }

    const resOk = NextResponse.json(
      { id: firma.id },
      { status: 201, headers: HEADERS_SIN_CACHE },
    );
    if (sesionRenovada) {
      const authConfig = obtenerConfigAuth();
      escribirCookieSesion(resOk, request, sesionRenovada, authConfig.sessionSecret);
    }
    return resOk;
  } catch {
    return NextResponse.json(
      {
        codigo: "COPILOTO_NO_DISPONIBLE",
        mensaje: "La subida de la imagen tardó demasiado. Intenta de nuevo.",
      },
      { status: 503, headers: HEADERS_SIN_CACHE },
    );
  } finally {
    clearTimeout(timer);
  }
}
