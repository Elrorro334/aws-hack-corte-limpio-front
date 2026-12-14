"use client";

import { X } from "lucide-react";
import type { EstadoFiltroCotizacion, FiltrosCotizaciones } from "../domain/modelos";

export interface ChipsFiltrosProps {
  filtros: FiltrosCotizaciones;
  onQuitarBusqueda: () => void;
  onQuitarEstado: () => void;
  onQuitarFechas: () => void;
  onLimpiarTodo: () => void;
}

function etiquetaEstado(estado: EstadoFiltroCotizacion): string | null {
  if (estado === "completas") {
    return "Completas";
  }
  if (estado === "por_completar") {
    return "Por completar";
  }
  return null;
}

function etiquetaFechas(desde?: string, hasta?: string): string | null {
  if (desde && hasta) {
    return `Del ${desde} al ${hasta}`;
  }
  if (desde) {
    return `Desde ${desde}`;
  }
  if (hasta) {
    return `Hasta ${hasta}`;
  }
  return null;
}

const CLASE_CHIP =
  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-marca-azul/30 bg-marca-azul-suave pl-3.5 pr-1.5 text-sm font-medium text-marca-azul";

const CLASE_BOTON_QUITAR =
  "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-marca-azul transition-colors duration-200 motion-reduce:transition-none hover:bg-marca-azul/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul";

export function ChipsFiltros({
  filtros,
  onQuitarBusqueda,
  onQuitarEstado,
  onQuitarFechas,
  onLimpiarTodo,
}: Readonly<ChipsFiltrosProps>) {
  const textoQ = filtros.q?.trim() ?? "";
  const textoEstado = filtros.estado ? etiquetaEstado(filtros.estado) : null;
  const textoFechas = etiquetaFechas(filtros.desde, filtros.hasta);

  if (textoQ.length < 2 && !textoEstado && !textoFechas) {
    return null;
  }

  return (
    <div aria-label="Filtros activos" className="flex flex-wrap items-center gap-2">
      {textoQ.length >= 2 ? (
        <span className={CLASE_CHIP}>
          <span>Búsqueda: {textoQ}</span>
          <button
            type="button"
            aria-label="Quitar búsqueda"
            onClick={onQuitarBusqueda}
            className={CLASE_BOTON_QUITAR}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </span>
      ) : null}

      {textoEstado ? (
        <span className={CLASE_CHIP}>
          <span>{textoEstado}</span>
          <button
            type="button"
            aria-label="Quitar filtro de estado"
            onClick={onQuitarEstado}
            className={CLASE_BOTON_QUITAR}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </span>
      ) : null}

      {textoFechas ? (
        <span className={CLASE_CHIP}>
          <span>{textoFechas}</span>
          <button
            type="button"
            aria-label="Quitar filtro de fechas"
            onClick={onQuitarFechas}
            className={CLASE_BOTON_QUITAR}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </span>
      ) : null}

      <button
        type="button"
        onClick={onLimpiarTodo}
        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-3 py-2 text-sm font-semibold text-texto-secundario transition-colors duration-200 motion-reduce:transition-none hover:bg-fondo hover:text-marca-marino focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
      >
        Limpiar todo
      </button>
    </div>
  );
}
