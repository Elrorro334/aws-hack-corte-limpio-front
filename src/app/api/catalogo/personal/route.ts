import type { NextRequest } from "next/server";
import { responderConRenovacion, verificarAccesoBff } from "@/server/api/respuestaBff";

export async function GET(request: NextRequest) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  return responderConRenovacion(request, {
    ruta: "/v1/catalogo/personal",
    metodo: "GET",
    sesion: acceso.sesion,
  });
}
