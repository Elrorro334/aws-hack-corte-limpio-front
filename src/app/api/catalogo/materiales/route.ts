import { NextResponse, type NextRequest } from "next/server";
import {
  MAX_CUERPO_CATALOGO_BYTES,
  leerJsonConLimite,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import { validarCrearMaterial } from "@/server/catalogo/esquemas";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

export async function POST(request: NextRequest) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const lectura = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_CATALOGO_BYTES,
  );
  if (!lectura.ok) {
    return lectura.respuesta;
  }

  const validado = validarCrearMaterial(lectura.datos);
  if (!validado.ok) {
    return NextResponse.json(
      { codigo: validado.codigo, mensaje: validado.mensaje },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  return responderConRenovacion(request, {
    ruta: "/v1/catalogo/materiales",
    metodo: "POST",
    sesion: acceso.sesion,
    cuerpo: validado.datos,
  });
}
