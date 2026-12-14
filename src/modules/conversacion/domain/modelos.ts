export type { FormatoImagenPermitido } from "@/shared/core/firmaImagen";

export interface CambiosTurno {
  readonly agregadas: readonly string[];
  readonly actualizadas: readonly string[];
  readonly eliminadas: readonly string[];
}

export interface TurnoConversacion {
  readonly turno: number;
  readonly texto: string;
  readonly imagenes: number;
  readonly respuesta: string;
  readonly cambios: CambiosTurno;
  readonly creadoEn: string;
}

export interface ConversacionCotizacion {
  readonly turnos: readonly TurnoConversacion[];
  readonly maximoTurnos: number;
}

export interface ResultadoMensaje<TCotizacion = unknown> {
  readonly cotizacion: TCotizacion;
  readonly mensaje: TurnoConversacion;
}

export type EstadoImagenAdjunta = "preparando" | "subiendo" | "lista" | "error";

export interface ImagenAdjunta {
  readonly localId: string;
  readonly previewUrl: string;
  readonly estado: EstadoImagenAdjunta;
  readonly cargaId?: string;
  readonly error?: string;
  readonly archivoOriginal: File;
}
