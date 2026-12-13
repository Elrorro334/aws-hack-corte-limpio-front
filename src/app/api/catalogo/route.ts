import { NextResponse, type NextRequest } from "next/server";
import { verificarAccesoBff } from "@/server/api/respuestaBff";
import { obtenerCatalogoCacheado } from "@/server/cache/catalogo";

export async function GET(request: NextRequest) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const resultado = await obtenerCatalogoCacheado(acceso.sesion);
  const headers = new Headers();
  if (resultado.status === 200) {
    headers.set("Cache-Control", "private, max-age=300");
  } else {
    headers.set("Cache-Control", "private, no-store");
  }
  if (resultado.retryAfter) {
    headers.set("Retry-After", resultado.retryAfter);
  }

  return NextResponse.json(resultado.datos, { status: resultado.status, headers });
}
