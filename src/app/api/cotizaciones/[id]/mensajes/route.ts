import { NextResponse, type NextRequest } from "next/server";
import {
  leerJsonConLimite,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import {
  ESQUEMA_ENVIAR_MENSAJE,
  MAX_CUERPO_MENSAJE_BYTES,
  TIMEOUT_MENSAJE_MS,
  ULID_RE,
  UUID_RE,
} from "@/server/conversacion/esquemas";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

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
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/mensajes`,
    metodo: "GET",
    sesion: acceso.sesion,
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!ULID_RE.test(id)) {
    return errorParametro("El identificador de la cotización no es válido.");
  }

  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
  if (!idempotencyKey || !UUID_RE.test(idempotencyKey)) {
    return errorParametro("Falta un encabezado Idempotency-Key UUID válido.");
  }

  const lectura = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_MENSAJE_BYTES,
  );
  if (!lectura.ok) {
    return lectura.respuesta;
  }

  const validado = ESQUEMA_ENVIAR_MENSAJE.safeParse(lectura.datos);
  if (!validado.success) {
    return errorParametro("Envía un mensaje de hasta 2000 caracteres o hasta 3 imágenes válidas.");
  }

  return responderConRenovacion<unknown>(request, {
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/mensajes`,
    metodo: "POST",
    sesion: acceso.sesion,
    cuerpo: validado.data,
    idempotencyKey,
    timeoutMs: TIMEOUT_MENSAJE_MS,
  });
}
