"use client";

import { createElement } from "react";
import { crearCasosUsoCotizaciones } from "./application/casosUso";
import { HttpCotizacionesGateway } from "./infrastructure/HttpCotizacionesGateway";
import { CotizacionNoEncontrada } from "./ui/CotizacionNoEncontrada";
import { FormularioDescripcion } from "./ui/FormularioDescripcion";
import { ListaCotizaciones } from "./ui/ListaCotizaciones";
import { VistaCotizacion } from "./ui/VistaCotizacion";
import type {
  FiltrosCotizaciones,
  ResumenCotizacionesUsuario,
} from "./domain/modelos";
import type { PaginaInicialBusqueda } from "./ui/useBusquedaCotizaciones";

export const casosUsoCotizaciones = crearCasosUsoCotizaciones(new HttpCotizacionesGateway());

export function PantallaListaCotizaciones({
  paginaInicial,
  archivadas,
  resumenInicial,
  filtrosIniciales,
}: Readonly<{
  paginaInicial: PaginaInicialBusqueda;
  archivadas: boolean;
  resumenInicial?: ResumenCotizacionesUsuario;
  filtrosIniciales?: FiltrosCotizaciones;
}>) {
  return createElement(ListaCotizaciones, {
    paginaInicial,
    archivadas,
    resumenInicial,
    filtrosIniciales,
    casosUso: casosUsoCotizaciones,
  });
}

export function PantallaCotizar() {
  return createElement(FormularioDescripcion, { casosUso: casosUsoCotizaciones });
}

export function PantallaCotizacion({
  id,
  abrirCompartirInicial = false,
}: Readonly<{ id: string; abrirCompartirInicial?: boolean }>) {
  return createElement(VistaCotizacion, {
    id,
    casosUso: casosUsoCotizaciones,
    habilitarCompartir: true,
    habilitarConversacion: true,
    abrirCompartirInicial,
  });
}

export function PantallaNoEncontrada() {
  return createElement(CotizacionNoEncontrada);
}

export type {
  Cotizacion,
  EstadoFiltroCotizacion,
  EstadoPartida,
  FiltrosCotizaciones,
  MaterialCatalogo,
  PaginaCotizaciones,
  Partida,
  PartidaEntrada,
  ResultadoBusquedaCotizaciones,
  ResumenCotizacion,
  ResumenCotizacionesUsuario,
  TipoPieza,
  Totales,
} from "./domain/modelos";
export type { PaginaInicialBusqueda } from "./ui/useBusquedaCotizaciones";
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
