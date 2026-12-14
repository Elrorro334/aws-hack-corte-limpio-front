import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { CotizacionBackendDto } from "@/server/api/clienteBackend";
import {
  leerJsonConLimite,
  MAX_CUERPO_ARCHIVO_BYTES,
  responderConRenovacion,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";

const ULID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;

const ESQUEMA_ARCHIVO = z
  .object({
    archivada: z.boolean(),
  })
  .strict();

function respuestaInvalida(mensaje: string): NextResponse {
  return NextResponse.json(
    { codigo: "PARAMETROS_INVALIDOS", mensaje },
    { status: 400, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!ULID_RE.test(id)) {
    return respuestaInvalida("El identificador de la cotización no es válido.");
  }

  const cuerpoLeido = await leerJsonConLimite<unknown>(
    request,
    "PARAMETROS_INVALIDOS",
    MAX_CUERPO_ARCHIVO_BYTES,
  );
  if (!cuerpoLeido.ok) {
    return cuerpoLeido.respuesta;
  }

  const validacion = ESQUEMA_ARCHIVO.safeParse(cuerpoLeido.datos);
  if (!validacion.success) {
    return respuestaInvalida("El cuerpo debe ser { archivada: boolean }.");
  }

  return responderConRenovacion<CotizacionBackendDto>(request, {
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/archivo`,
    metodo: "PUT",
    sesion: acceso.sesion,
    cuerpo: validacion.data,
  });
}
