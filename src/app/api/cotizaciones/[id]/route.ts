import type { NextRequest } from "next/server";
import { llamarBackend, type CotizacionBackendDto } from "@/server/api/clienteBackend";
import { respuestaSinCache, verificarAccesoBff } from "@/server/api/respuestaBff";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const { id } = await context.params;
  const resultado = await llamarBackend<CotizacionBackendDto>({
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}`,
    metodo: "GET",
    sesion: acceso.sesion,
  });

  return respuestaSinCache(resultado);
}
