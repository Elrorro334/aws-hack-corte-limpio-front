import { NextResponse, type NextRequest } from "next/server";
import {
  llamarBackend,
  type ActualizarPartidasBackendDto,
  type CotizacionBackendDto,
} from "@/server/api/clienteBackend";
import { respuestaSinCache, verificarAccesoBff } from "@/server/api/respuestaBff";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  let cuerpo: ActualizarPartidasBackendDto;
  try {
    cuerpo = (await request.json()) as ActualizarPartidasBackendDto;
  } catch {
    return NextResponse.json(
      { codigo: "PARTIDAS_INVALIDAS", mensaje: "El cuerpo de la solicitud no es JSON válido." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const { id } = await context.params;
  const resultado = await llamarBackend<CotizacionBackendDto>({
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/partidas`,
    metodo: "PUT",
    sesion: acceso.sesion,
    cuerpo,
  });

  return respuestaSinCache(resultado);
}
