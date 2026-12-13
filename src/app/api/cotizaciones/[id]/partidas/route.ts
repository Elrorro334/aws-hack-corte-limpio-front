import type { NextRequest } from "next/server";
import {
  llamarBackend,
  type ActualizarPartidasBackendDto,
  type CotizacionBackendDto,
} from "@/server/api/clienteBackend";
import {
  leerJsonConLimite,
  respuestaSinCache,
  verificarAccesoBff,
} from "@/server/api/respuestaBff";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const acceso = verificarAccesoBff(request, true);
  if (!acceso.ok) {
    return acceso.respuesta;
  }

  const cuerpoLeido = await leerJsonConLimite<ActualizarPartidasBackendDto>(
    request,
    "PARTIDAS_INVALIDAS",
  );
  if (!cuerpoLeido.ok) {
    return cuerpoLeido.respuesta;
  }

  const { id } = await context.params;
  const resultado = await llamarBackend<CotizacionBackendDto>({
    ruta: `/v1/cotizaciones/${encodeURIComponent(id)}/partidas`,
    metodo: "PUT",
    sesion: acceso.sesion,
    cuerpo: cuerpoLeido.datos,
  });

  return respuestaSinCache(resultado);
}
