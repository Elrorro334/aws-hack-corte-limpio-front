import { NextResponse, type NextRequest } from "next/server";
import {
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import {
  ESQUEMA_COMPARTIR,
  MAX_CUERPO_COMPARTIDO_BYTES,
  ULID_RE,
} from "@/server/compartir/esquemas";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

function errorOrigen(): NextResponse {
  return NextResponse.json(
    { codigo: "NO_AUTENTICADO", mensaje: "Origen de solicitud no permitido." },
    { status: 403, headers: HEADERS_SIN_CACHE },
  );
}

function errorParametro(mensaje: string): NextResponse {
  return NextResponse.json(
    { codigo: "PARAMETROS_INVALIDOS", mensaje },
    { status: 400, headers: HEADERS_SIN_CACHE },
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const { id } = await context.params;
  if (!ULID_RE.test(id)) {
    return errorParametro("El identificador de la cotización no es válido.");
  }

  return responderConRenovacion<unknown>(request, {
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/compartido`,
    metodo: "GET",
    sesion: acceso.sesion,
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!request.headers.get("origin")) {
    return errorOrigen();
  }

  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const { id } = await context.params;
  if (!ULID_RE.test(id)) {
    return errorParametro("El identificador de la cotización no es válido.");
  }

  const contentLength = Number.parseInt(request.headers.get("content-length") ?? "", 10);
  if (Number.isFinite(contentLength) && contentLength > MAX_CUERPO_COMPARTIDO_BYTES) {
    return errorParametro("La solicitud excede el límite permitido de 1 KB.");
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return errorParametro("El cuerpo de la solicitud no es JSON válido.");
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_CUERPO_COMPARTIDO_BYTES) {
    return errorParametro("La solicitud excede el límite permitido de 1 KB.");
  }

  let cuerpo: Record<string, unknown> = {};
  if (rawText.trim().length > 0) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return errorParametro("El cuerpo de la solicitud no es JSON válido.");
    }
    const validacion = ESQUEMA_COMPARTIR.safeParse(parsed);
    if (!validacion.success) {
      return errorParametro("Las opciones para compartir no son válidas.");
    }
    cuerpo = validacion.data;
  }

  return responderConRenovacion<unknown>(request, {
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/compartido`,
    metodo: "PUT",
    sesion: acceso.sesion,
    cuerpo,
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!request.headers.get("origin")) {
    return errorOrigen();
  }

  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const { id } = await context.params;
  if (!ULID_RE.test(id)) {
    return errorParametro("El identificador de la cotización no es válido.");
  }

  return responderConRenovacion<void>(request, {
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/compartido`,
    metodo: "DELETE",
    sesion: acceso.sesion,
  });
}
