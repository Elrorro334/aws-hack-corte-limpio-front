import { NextResponse, type NextRequest } from "next/server";
import type { ResultadoBusquedaBackendDto } from "@/server/api/clienteBackend";
import {
  leerJsonConLimite,
  MAX_CUERPO_BUSQUEDA_BYTES,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import { ESQUEMA_BUSQUEDA_SERVIDOR } from "@/server/cotizaciones/filtrosServidor";

export async function POST(request: NextRequest) {
  if (!request.headers.get("origin")) {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "Origen de solicitud no permitido." },
      { status: 403, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const cuerpoLeido = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_BUSQUEDA_BYTES,
  );
  if (!cuerpoLeido.ok) {
    return cuerpoLeido.respuesta;
  }

  const validacion = ESQUEMA_BUSQUEDA_SERVIDOR.safeParse(cuerpoLeido.datos);
  if (!validacion.success) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "Los filtros de búsqueda no son válidos." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  return responderConRenovacion<ResultadoBusquedaBackendDto>(request, {
    ruta: "/v1/cotizaciones/busquedas",
    metodo: "POST",
    sesion: acceso.sesion,
    cuerpo: validacion.data,
  });
}
