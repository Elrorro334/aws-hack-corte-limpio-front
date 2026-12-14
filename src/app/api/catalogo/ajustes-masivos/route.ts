import { NextResponse, type NextRequest } from "next/server";
import {
  MAX_CUERPO_CATALOGO_BYTES,
  leerJsonConLimite,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import { ESQUEMA_AJUSTE_MASIVO, esUuidValido } from "@/server/catalogo/esquemas";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

export async function POST(request: NextRequest) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const claveIdempotencia = request.headers.get("Idempotency-Key");
  if (!esUuidValido(claveIdempotencia)) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "Falta un encabezado Idempotency-Key válido." },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  const lectura = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_CATALOGO_BYTES,
  );
  if (!lectura.ok) {
    return lectura.respuesta;
  }

  const validado = ESQUEMA_AJUSTE_MASIVO.safeParse(lectura.datos);
  if (!validado.success) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "Los parámetros del ajuste masivo no son válidos." },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  return responderConRenovacion(request, {
    ruta: "/v1/catalogo/ajustes-masivos",
    metodo: "POST",
    sesion: acceso.sesion,
    cuerpo: validado.data,
    idempotencyKey: claveIdempotencia.trim(),
  });
}
