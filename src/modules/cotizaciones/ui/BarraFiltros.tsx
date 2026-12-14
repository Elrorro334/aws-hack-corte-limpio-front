"use client";

import { Calendar, Search, SlidersHorizontal, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Boton } from "@/shared/ui";
import { rangoAtajo, validarFiltros } from "../domain/filtros";
import type { AtajoFecha, EstadoFiltroCotizacion } from "../domain/modelos";

export interface BarraFiltrosProps {
  textoBusqueda: string;
  estado: EstadoFiltroCotizacion;
  desde?: string;
  hasta?: string;
  onCambiarTexto: (valor: string) => void;
  onEnviarTexto: (valor: string) => void;
  onCambiarEstado: (estado: EstadoFiltroCotizacion) => void;
  onCambiarFechas: (rango: { desde?: string; hasta?: string }) => void;
}

const OPCIONES_ESTADO: ReadonlyArray<{ valor: EstadoFiltroCotizacion; etiqueta: string }> = [
  { valor: "todas", etiqueta: "Todas" },
  { valor: "completas", etiqueta: "Completas" },
  { valor: "por_completar", etiqueta: "Por completar" },
];

const ATAJOS_FECHA: ReadonlyArray<{ valor: AtajoFecha; etiqueta: string }> = [
  { valor: "este_mes", etiqueta: "Este mes" },
  { valor: "mes_pasado", etiqueta: "Mes pasado" },
  { valor: "ultimos_90_dias", etiqueta: "Últimos 90 días" },
];

function estiloOpcion(activa: boolean): string {
  if (activa) {
    return "inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-marca-azul/40 bg-marca-azul-suave px-3 py-2 text-sm font-semibold text-marca-azul transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul";
  }
  return "inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-borde bg-superficie px-3 py-2 text-sm font-medium text-texto transition-colors duration-200 motion-reduce:transition-none hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul";
}

export function BarraFiltros({
  textoBusqueda,
  estado,
  desde,
  hasta,
  onCambiarTexto,
  onEnviarTexto,
  onCambiarEstado,
  onCambiarFechas,
}: Readonly<BarraFiltrosProps>) {
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [rangoAbierto, setRangoAbierto] = useState(false);
  const [desdeBorrador, setDesdeBorrador] = useState(desde ?? "");
  const [hastaBorrador, setHastaBorrador] = useState(hasta ?? "");
  const [errorFecha, setErrorFecha] = useState<string | null>(null);

  const conteoFiltros = (estado !== "todas" ? 1 : 0) + (desde || hasta ? 1 : 0);
  const etiquetaPanel = conteoFiltros > 0 ? `Filtros (${conteoFiltros})` : "Filtros";

  function manejarSubmitBusqueda(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    onEnviarTexto(textoBusqueda);
  }

  function manejarAtajo(atajo: AtajoFecha) {
    setErrorFecha(null);
    setRangoAbierto(false);
    const rango = rangoAtajo(atajo);
    setDesdeBorrador(rango.desde);
    setHastaBorrador(rango.hasta);
    onCambiarFechas(rango);
  }

  function manejarAplicarRango() {
    const validacion = validarFiltros({
      desde: desdeBorrador || undefined,
      hasta: hastaBorrador || undefined,
    });
    if (!validacion.ok) {
      setErrorFecha(validacion.error.mensaje);
      return;
    }
    setErrorFecha(null);
    onCambiarFechas({
      desde: validacion.valor.desde,
      hasta: validacion.valor.hasta,
    });
  }

  return (
    <section aria-label="Búsqueda y filtros" className="space-y-3 rounded-xl border border-borde bg-superficie p-4 shadow-xs">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <form onSubmit={manejarSubmitBusqueda} className="relative flex-1" role="search">
          <label htmlFor="buscar-cotizaciones" className="sr-only">
            Buscar cotizaciones por cliente o descripción
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-texto-secundario"
            aria-hidden="true"
          />
          <input
            id="buscar-cotizaciones"
            type="search"
            value={textoBusqueda}
            onChange={(e) => onCambiarTexto(e.target.value)}
            placeholder="Buscar por cliente o descripción..."
            maxLength={80}
            className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie py-2 pr-11 pl-9 text-base text-texto placeholder:text-texto-secundario focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
          />
          {textoBusqueda.length > 0 ? (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => onCambiarTexto("")}
              className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-texto-secundario hover:bg-fondo hover:text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </form>

        <button
          type="button"
          aria-expanded={panelAbierto}
          onClick={() => setPanelAbierto((abierto) => !abierto)}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-borde bg-fondo px-4 py-2 text-sm font-semibold text-texto transition-colors duration-200 motion-reduce:transition-none hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>{etiquetaPanel}</span>
        </button>
      </div>

      <div
        className={`${panelAbierto ? "flex" : "hidden"} flex-col gap-3 border-t border-borde pt-3 sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:justify-between`}
      >
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
          {OPCIONES_ESTADO.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              aria-pressed={estado === opcion.valor}
              onClick={() => onCambiarEstado(opcion.valor)}
              className={estiloOpcion(estado === opcion.valor)}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Filtrar por fecha" className="flex flex-wrap gap-2">
          {ATAJOS_FECHA.map((atajo) => (
            <button
              key={atajo.valor}
              type="button"
              onClick={() => manejarAtajo(atajo.valor)}
              className={estiloOpcion(false)}
            >
              {atajo.etiqueta}
            </button>
          ))}
          <button
            type="button"
            aria-expanded={rangoAbierto}
            onClick={() => {
              setErrorFecha(null);
              setRangoAbierto((abierto) => !abierto);
            }}
            className={estiloOpcion(rangoAbierto || Boolean(desde || hasta))}
          >
            <Calendar className="mr-1.5 h-4 w-4" aria-hidden="true" />
            <span>Rango…</span>
          </button>
        </div>
      </div>

      {rangoAbierto ? (
        <div className="space-y-2 border-t border-borde pt-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="filtro-desde" className="mb-1 block text-xs font-semibold text-texto">
                Desde
              </label>
              <input
                id="filtro-desde"
                type="date"
                value={desdeBorrador}
                onChange={(e) => {
                  setDesdeBorrador(e.target.value);
                  setErrorFecha(null);
                }}
                className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
              />
            </div>

            <div className="flex-1">
              <label htmlFor="filtro-hasta" className="mb-1 block text-xs font-semibold text-texto">
                Hasta
              </label>
              <input
                id="filtro-hasta"
                type="date"
                value={hastaBorrador}
                onChange={(e) => {
                  setHastaBorrador(e.target.value);
                  setErrorFecha(null);
                }}
                className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
              />
            </div>

            <Boton variante="primario" onClick={manejarAplicarRango}>
              Aplicar rango
            </Boton>
          </div>

          {errorFecha ? (
            <p role="alert" className="text-xs font-medium text-peligro">
              {errorFecha}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
