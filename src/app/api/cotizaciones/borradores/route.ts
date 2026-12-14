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
import {
  TIMEOUT_MENSAJE_MS,
  ULID_RE,
} from "@/server/conversacion/esquemas";

type BorradorConImagenes = GenerarBorradorBackendDto & { imagenes?: unknown };

function imagenesValidas(valor: unknown): valor is string[] {
  if (!Array.isArray(valor) || valor.length > 3) {
    return false;
  }
  const unicos = new Set<string>();
  for (const item of valor) {
    if (typeof item !== "string" || !ULID_RE.test(item) || unicos.has(item)) {
      return false;
    }
    unicos.add(item);
  }
  return true;
}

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

  const cuerpoLeido = await leerJsonConLimite<BorradorConImagenes>(
    request,
    "DESCRIPCION_INVALIDA",
  );
  if (!cuerpoLeido.ok) {
    return cuerpoLeido.respuesta;
  }

  const imagenes = cuerpoLeido.datos?.imagenes;
  if (imagenes !== undefined && !imagenesValidas(imagenes)) {
    return NextResponse.json(
      { codigo: "DESCRIPCION_INVALIDA", mensaje: "Adjunta hasta 3 imágenes válidas." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const resultado = await llamarBackend<CotizacionBackendDto>({
    ruta: "/v1/cotizaciones/borradores",
    metodo: "POST",
    sesion: acceso.sesion,
    cuerpo: cuerpoLeido.datos,
    idempotencyKey,
    ...(Array.isArray(imagenes) && imagenes.length > 0 ? { timeoutMs: TIMEOUT_MENSAJE_MS } : {}),
  });

  return respuestaSinCache(resultado);
}
