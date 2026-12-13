"use client";

import { crearCasosUsoCotizaciones } from "./application/casosUso";
import { HttpCotizacionesGateway } from "./infrastructure/HttpCotizacionesGateway";
import { FormularioDescripcion } from "./ui/FormularioDescripcion";

export const casosUsoCotizaciones = crearCasosUsoCotizaciones(new HttpCotizacionesGateway());

export function PantallaCotizar() {
  return <FormularioDescripcion casosUso={casosUsoCotizaciones} />;
}

export type {
  Cotizacion,
  EstadoPartida,
  MaterialCatalogo,
  Partida,
  PartidaEntrada,
  TipoPieza,
  Totales,
} from "./domain/modelos";
export { ETIQUETAS_TIPO_PIEZA, TIPOS_PIEZA } from "./domain/modelos";
export {
  LONGITUD_MAXIMA_CLIENTE,
  LONGITUD_MAXIMA_DESCRIPCION,
  formatearMedida,
  formatearMxn,
  formatearPorcentajeIva,
  metrosAMilimetros,
  milimetrosAMetrosTexto,
} from "./domain/reglas";
