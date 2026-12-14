import { crearCasosUsoConversacion } from "./application/casosUso";
import { HttpCargasGateway } from "./infrastructure/HttpCargasGateway";
import { HttpConversacionGateway } from "./infrastructure/HttpConversacionGateway";
import { PreparadorImagenCanvas } from "./infrastructure/PreparadorImagenCanvas";
import { ReconocedorVozNavegador } from "./infrastructure/ReconocedorVozNavegador";

export const cargasGatewayDefecto = new HttpCargasGateway();
export const preparadorImagenDefecto = new PreparadorImagenCanvas();
export const reconocedorVozDefecto = new ReconocedorVozNavegador();
export const casosUsoConversacionDefecto = crearCasosUsoConversacion(
  cargasGatewayDefecto,
  new HttpConversacionGateway(),
);

export type {
  CallbacksReconocedorVoz,
  CargasGateway,
  ConversacionGateway,
  EventoResultadoVoz,
  PreparadorImagen,
  ReconocedorVoz,
  SolicitudEnviarMensaje,
} from "./application/puertos";
export type { CasosUsoConversacion } from "./application/casosUso";
export { crearCasosUsoConversacion } from "./application/casosUso";
export type {
  CambiosTurno,
  ConversacionCotizacion,
  EstadoImagenAdjunta,
  FormatoImagenPermitido,
  ImagenAdjunta,
  ResultadoMensaje,
  TurnoConversacion,
} from "./domain/modelos";
export {
  CLAVE_AVISO_DICTADO,
  LIMITES_IMAGEN,
  MAX_LONGITUD_MENSAJE_CONV,
  MAX_TURNOS_CONVERSACION,
  UMBRAL_CONTADOR_MENSAJE,
  dimensionesObjetivo,
  esFormatoImagenPermitido,
  fasesProgreso,
  firmaImagen,
  insertarTextoEnCursor,
  mensajeErrorDictado,
  textoChips,
} from "./domain/reglas";
export { AvisoDictado } from "./ui/AvisoDictado";
export { Compositor } from "./ui/Compositor";
export { PanelConversacion } from "./ui/PanelConversacion";
export { useDictado } from "./ui/useDictado";
export { useImagenes } from "./ui/useImagenes";
