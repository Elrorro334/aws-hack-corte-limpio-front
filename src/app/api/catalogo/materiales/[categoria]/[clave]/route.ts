import { NextResponse, type NextRequest } from "next/server";
import {
  MAX_CUERPO_CATALOGO_BYTES,
  leerJsonConLimite,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import {
  ESQUEMA_ACTUALIZAR_MATERIAL,
  ESQUEMA_CATEGORIA_CATALOGO,
  ESQUEMA_CLAVE_MATERIAL,
} from "@/server/catalogo/esquemas";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

interface ContextoRuta {
  params: Promise<{ categoria: string; clave: string }>;
}

function validarSegmentos(categoria: string, clave: string) {
  const cat = ESQUEMA_CATEGORIA_CATALOGO.safeParse(categoria);
  const cl = ESQUEMA_CLAVE_MATERIAL.safeParse(clave);
  if (!cat.success || !cl.success) {
    return null;
  }
  return { categoria: cat.data, clave: cl.data };
}

export async function PUT(request: NextRequest, contexto: ContextoRuta) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const { categoria, clave } = await contexto.params;
  const segmentos = validarSegmentos(categoria, clave);
  if (!segmentos) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "La categoría o la clave del material no son válidas." },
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

  const validado = ESQUEMA_ACTUALIZAR_MATERIAL.safeParse(lectura.datos);
  if (!validado.success) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "Los datos para actualizar el material no son válidos." },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  return responderConRenovacion(request, {
    ruta: `/v1/catalogo/materiales/${encodeURIComponent(segmentos.categoria)}/${encodeURIComponent(segmentos.clave)}`,
    metodo: "PUT",
    sesion: acceso.sesion,
    cuerpo: validado.data,
  });
}

export async function DELETE(request: NextRequest, contexto: ContextoRuta) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const { categoria, clave } = await contexto.params;
  const segmentos = validarSegmentos(categoria, clave);
  if (!segmentos) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "La categoría o la clave del material no son válidas." },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  return responderConRenovacion(request, {
    ruta: `/v1/catalogo/materiales/${encodeURIComponent(segmentos.categoria)}/${encodeURIComponent(segmentos.clave)}`,
    metodo: "DELETE",
    sesion: acceso.sesion,
  });
}
