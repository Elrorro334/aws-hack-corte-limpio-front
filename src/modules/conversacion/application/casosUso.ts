import { fallo, type Result } from "@/shared/core/result";
import type { ConversacionCotizacion, ResultadoMensaje } from "../domain/modelos";
import { LIMITES_IMAGEN, MAX_LONGITUD_MENSAJE_CONV } from "../domain/reglas";
import type { CargasGateway, ConversacionGateway, SolicitudEnviarMensaje } from "./puertos";

export interface CasosUsoConversacion<TCotizacion = unknown> {
  subirImagen(blob: Blob, nombre?: string): Promise<Result<{ readonly id: string }>>;
  listarMensajes(cotizacionId: string): Promise<Result<ConversacionCotizacion>>;
  enviarMensaje(
    cotizacionId: string,
    solicitud: SolicitudEnviarMensaje,
  ): Promise<Result<ResultadoMensaje<TCotizacion>>>;
}

export function crearCasosUsoConversacion<TCotizacion = unknown>(
  cargasGateway: CargasGateway,
  conversacionGateway: ConversacionGateway<TCotizacion>,
): CasosUsoConversacion<TCotizacion> {
  return {
    subirImagen(blob: Blob, nombre?: string) {
      return cargasGateway.subirImagen(blob, nombre);
    },

    listarMensajes(cotizacionId: string) {
      return conversacionGateway.listar(cotizacionId);
    },

    async enviarMensaje(cotizacionId: string, solicitud: SolicitudEnviarMensaje) {
      const texto = solicitud.texto?.trim() ?? "";
      const imagenes = solicitud.imagenes ?? [];

      if (texto.length > MAX_LONGITUD_MENSAJE_CONV) {
        return fallo({
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: `El mensaje no puede superar ${MAX_LONGITUD_MENSAJE_CONV} caracteres.`,
        });
      }

      if (imagenes.length > LIMITES_IMAGEN.maxPorMensaje) {
        return fallo({
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: `Puedes adjuntar hasta ${LIMITES_IMAGEN.maxPorMensaje} imágenes por mensaje.`,
        });
      }

      if (texto.length === 0 && imagenes.length === 0) {
        return fallo({
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "Escribe un mensaje o adjunta al menos una imagen.",
        });
      }

      return conversacionGateway.enviar(cotizacionId, {
        ...(texto.length > 0 ? { texto } : {}),
        ...(imagenes.length > 0 ? { imagenes } : {}),
        idempotencyKey: solicitud.idempotencyKey,
      });
    },
  };
}
