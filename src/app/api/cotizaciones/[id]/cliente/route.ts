import { NextResponse, type NextRequest } from "next/server";
import type { CotizacionBackendDto } from "@/server/api/clienteBackend";
import {
  leerJsonConLimite,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";
import {
  ESQUEMA_CAMBIAR_CLIENTE,
  MAX_CUERPO_CLIENTE_BYTES,
  ULID_RE,
} from "@/server/compartir/esquemas";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!ULID_RE.test(id)) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "El identificador de la cotización no es válido." },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  const cuerpoLeido = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_CLIENTE_BYTES,
  );
  if (!cuerpoLeido.ok) {
    return cuerpoLeido.respuesta;
  }

  const validacion = ESQUEMA_CAMBIAR_CLIENTE.safeParse(cuerpoLeido.datos);
  if (!validacion.success) {
    return NextResponse.json(
      { codigo: "PARAMETROS_INVALIDOS", mensaje: "El nombre del cliente debe tener entre 1 y 120 caracteres." },
      { status: 400, headers: HEADERS_SIN_CACHE },
    );
  }

  return responderConRenovacion<CotizacionBackendDto>(request, {
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/cliente`,
    metodo: "PUT",
    sesion: acceso.sesion,
    cuerpo: validacion.data,
  });
}
