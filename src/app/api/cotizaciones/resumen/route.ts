import type { NextRequest } from "next/server";
import type { ResumenCotizacionesBackendDto } from "@/server/api/clienteBackend";
import { responderConRenovacion, verificarAccesoBff } from "@/server/api/respuestaBff";

export async function GET(request: NextRequest) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  return responderConRenovacion<ResumenCotizacionesBackendDto>(request, {
    ruta: "/v1/cotizaciones/resumen",
    metodo: "GET",
    sesion: acceso.sesion,
  });
}
