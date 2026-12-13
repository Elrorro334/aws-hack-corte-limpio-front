import { NextResponse, type NextRequest } from "next/server";
import {
  llamarBackend,
  type CotizacionBackendDto,
  type GenerarBorradorBackendDto,
} from "@/server/api/clienteBackend";
import { respuestaSinCache, verificarAccesoBff } from "@/server/api/respuestaBff";

export async function POST(request: NextRequest) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  let cuerpo: GenerarBorradorBackendDto;
  try {
    cuerpo = (await request.json()) as GenerarBorradorBackendDto;
  } catch {
    return NextResponse.json(
      { codigo: "DESCRIPCION_INVALIDA", mensaje: "El cuerpo de la solicitud no es JSON válido." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const idempotencyKey = request.headers.get("Idempotency-Key") ?? undefined;
  const resultado = await llamarBackend<CotizacionBackendDto>({
    ruta: "/v1/cotizaciones/borradores",
    metodo: "POST",
    sesion: acceso.sesion,
    cuerpo,
    idempotencyKey,
  });

  return respuestaSinCache(resultado);
}
