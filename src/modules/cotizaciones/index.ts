"use client";

import { createElement } from "react";
import { crearCasosUsoCotizaciones } from "./application/casosUso";
import { HttpCotizacionesGateway } from "./infrastructure/HttpCotizacionesGateway";
import { CotizacionNoEncontrada } from "./ui/CotizacionNoEncontrada";
import { FormularioDescripcion } from "./ui/FormularioDescripcion";
import { ListaCotizaciones } from "./ui/ListaCotizaciones";
import { VistaCotizacion } from "./ui/VistaCotizacion";
import type { PaginaCotizaciones } from "./domain/modelos";

export const casosUsoCotizaciones = crearCasosUsoCotizaciones(new HttpCotizacionesGateway());

export function PantallaListaCotizaciones({
  paginaInicial,
  archivadas,
}: Readonly<{
  paginaInicial: PaginaCotizaciones;
  archivadas: boolean;
}>) {
  return createElement(ListaCotizaciones, {
    paginaInicial,
    archivadas,
    casosUso: casosUsoCotizaciones,
  });
}

export function PantallaCotizar() {
  return createElement(FormularioDescripcion, { casosUso: casosUsoCotizaciones });
}

export function PantallaCotizacion({ id }: { id: string }) {
  return createElement(VistaCotizacion, { id, casosUso: casosUsoCotizaciones });
}

export function PantallaNoEncontrada() {
  return createElement(CotizacionNoEncontrada);
}

export type {
  Cotizacion,
  EstadoPartida,
  MaterialCatalogo,
  PaginaCotizaciones,
  Partida,
  PartidaEntrada,
  ResumenCotizacion,
  TipoPieza,
  Totales,
} from "./domain/modelos";
export { ETIQUETAS_TIPO_PIEZA, TIPOS_PIEZA } from "./domain/modelos";
export {
  LONGITUD_MAXIMA_CLIENTE,
  LONGITUD_MAXIMA_DESCRIPCION,
  ZONA_HORARIA_MX,
  formatearFechaAbsoluta,
  formatearFechaRelativa,
  formatearMedida,
  formatearMxn,
  formatearPorcentajeIva,
  metrosAMilimetros,
  milimetrosAMetrosTexto,
  textoPendientes,
} from "./domain/reglas";
