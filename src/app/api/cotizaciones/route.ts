import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { ListaCotizacionesBackendDto } from "@/server/api/clienteBackend";
import { responderConRenovacion, verificarAccesoBff } from "@/server/api/respuestaBff";

const ESQUEMA_CONSULTA = z
  .object({
    limite: z
      .string()
      .regex(/^(?:[1-9]|[1-4]\d|50)$/)
      .optional(),
    cursor: z
      .string()
      .regex(/^[A-Za-z0-9_-]{1,128}$/)
      .optional(),
    archivadas: z.enum(["true", "false"]).optional(),
  })
  .strict();

function respuestaParametrosInvalidos(): NextResponse {
  return NextResponse.json(
    {
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los parámetros de consulta no son válidos.",
    },
    { status: 400, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET(request: NextRequest) {
  const acceso = verificarAccesoBff(request, false);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const entrada: Record<string, string> = {};
  for (const [clave, valor] of request.nextUrl.searchParams.entries()) {
    if (Object.hasOwn(entrada, clave)) {
      return respuestaParametrosInvalidos();
    }
    entrada[clave] = valor;
  }

  const validacion = ESQUEMA_CONSULTA.safeParse(entrada);
  if (!validacion.success) {
    return respuestaParametrosInvalidos();
  }

  const params = new URLSearchParams();
  if (validacion.data.limite !== undefined) {
    params.set("limite", validacion.data.limite);
  }
  if (validacion.data.archivadas !== undefined) {
    params.set("archivadas", validacion.data.archivadas);
  }
  if (validacion.data.cursor !== undefined) {
    params.set("cursor", validacion.data.cursor);
  }

  const query = params.toString();
  const ruta = query.length > 0 ? `/v1/cotizaciones?${query}` : "/v1/cotizaciones";

  return responderConRenovacion<ListaCotizacionesBackendDto>(request, {
    ruta,
    metodo: "GET",
    sesion: acceso.sesion,
  });
}
