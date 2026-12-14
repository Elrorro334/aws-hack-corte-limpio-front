import type { Result } from "@/shared/core/result";
import { ejecutarFetchJson } from "@/shared/infrastructure/http";
import type { ConversacionGateway, SolicitudEnviarMensaje } from "../application/puertos";
import type { ConversacionCotizacion, ResultadoMensaje } from "../domain/modelos";

const TIMEOUT_TURNO_MS = 30_000;

export class HttpConversacionGateway<TCotizacion = unknown>
  implements ConversacionGateway<TCotizacion>
{
  async listar(cotizacionId: string): Promise<Result<ConversacionCotizacion>> {
    return ejecutarFetchJson<ConversacionCotizacion>(
      `/api/cotizaciones/${encodeURIComponent(cotizacionId)}/mensajes`,
      { method: "GET" },
    );
  }

  async enviar(
    cotizacionId: string,
    solicitud: SolicitudEnviarMensaje,
  ): Promise<Result<ResultadoMensaje<TCotizacion>>> {
    return ejecutarFetchJson<ResultadoMensaje<TCotizacion>>(
      `/api/cotizaciones/${encodeURIComponent(cotizacionId)}/mensajes`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": solicitud.idempotencyKey,
        },
        body: JSON.stringify({
          ...(solicitud.texto !== undefined ? { texto: solicitud.texto } : {}),
          ...(solicitud.imagenes !== undefined ? { imagenes: solicitud.imagenes } : {}),
        }),
      },
      TIMEOUT_TURNO_MS,
    );
  }
}
