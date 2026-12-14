import type { Result } from "@/shared/core/result";
import type { ConversacionCotizacion, ResultadoMensaje } from "../domain/modelos";

export interface CargasGateway {
  subirImagen(blob: Blob, nombre?: string): Promise<Result<{ readonly id: string }>>;
}

export interface SolicitudEnviarMensaje {
  readonly texto?: string;
  readonly imagenes?: readonly string[];
  readonly idempotencyKey: string;
}

export interface ConversacionGateway<TCotizacion = unknown> {
  listar(cotizacionId: string): Promise<Result<ConversacionCotizacion>>;
  enviar(
    cotizacionId: string,
    solicitud: SolicitudEnviarMensaje,
  ): Promise<Result<ResultadoMensaje<TCotizacion>>>;
}

export interface PreparadorImagen {
  preparar(archivo: File): Promise<Result<Blob>>;
}

export interface EventoResultadoVoz {
  readonly texto: string;
  readonly esFinal: boolean;
}

export interface CallbacksReconocedorVoz {
  readonly onResultado: (evento: EventoResultadoVoz) => void;
  readonly onError: (codigo: string) => void;
  readonly onFin: () => void;
}

export interface ReconocedorVoz {
  readonly disponible: boolean;
  iniciar(callbacks: CallbacksReconocedorVoz): void;
  detener(): void;
}
