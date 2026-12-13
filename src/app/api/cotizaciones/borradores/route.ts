import { NextResponse, type NextRequest } from "next/server";
import {
  llamarBackend,
  type CotizacionBackendDto,
  type GenerarBorradorBackendDto,
} from "@/server/api/clienteBackend";
import {
  leerJsonConLimite,
  respuestaSinCache,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";

export async function POST(request: NextRequest) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey || idempotencyKey.trim().length === 0) {
    return NextResponse.json(
      { codigo: "DESCRIPCION_INVALIDA", mensaje: "Falta el encabezado obligatorio Idempotency-Key." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const cuerpoLeido = await leerJsonConLimite<GenerarBorradorBackendDto>(
    request,
    "DESCRIPCION_INVALIDA",
  );
  if (!cuerpoLeido.ok) {
    return cuerpoLeido.respuesta;
  }

  const resultado = await llamarBackend<CotizacionBackendDto>({
    ruta: "/v1/cotizaciones/borradores",
    metodo: "POST",
    sesion: acceso.sesion,
    cuerpo: cuerpoLeido.datos,
    idempotencyKey,
  });

  return respuestaSinCache(resultado);
}
