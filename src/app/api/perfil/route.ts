import { NextResponse, type NextRequest } from "next/server";
import {
  leerJsonConLimite,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import {
  ESQUEMA_PERFIL_ENTRADA,
  MAX_CUERPO_PERFIL_BYTES,
} from "@/server/compartir/esquemas";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  return responderConRenovacion<unknown>(request, {
    ruta: "/v1/perfil",
    metodo: "GET",
    sesion: acceso.sesion,
  });
}

export async function PUT(request: NextRequest) {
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

  const cuerpoLeido = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_PERFIL_BYTES,
  );
  if (!cuerpoLeido.ok) {
    return cuerpoLeido.respuesta;
  }

  const validacion = ESQUEMA_PERFIL_ENTRADA.safeParse(cuerpoLeido.datos);
  if (!validacion.success) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "Los datos del taller no son válidos." },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  return responderConRenovacion<unknown>(request, {
    ruta: "/v1/perfil",
    metodo: "PUT",
    sesion: acceso.sesion,
    cuerpo: validacion.data,
  });
}
