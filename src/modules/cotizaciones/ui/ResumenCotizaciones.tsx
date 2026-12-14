"use client";

import { AlertCircle, Calendar, FileText } from "lucide-react";
import { nombreMes, textoContador } from "../domain/filtros";
import type { ResumenCotizacionesUsuario } from "../domain/modelos";
import { formatearMxn } from "../domain/reglas";

export interface ResumenCotizacionesProps {
  resumen: ResumenCotizacionesUsuario;
  onSeleccionarActivas: () => void;
  onSeleccionarPorCompletar: () => void;
  onSeleccionarMes: () => void;
}

const CLASE_TARJETA =
  "flex min-h-[104px] w-full cursor-pointer flex-col justify-between rounded-xl border border-borde bg-superficie p-4 text-left shadow-sm transition-colors duration-200 motion-reduce:transition-none hover:border-marca-azul/50 hover:bg-marca-azul-suave/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-fondo";

export function ResumenCotizaciones({
  resumen,
  onSeleccionarActivas,
  onSeleccionarPorCompletar,
  onSeleccionarMes,
}: Readonly<ResumenCotizacionesProps>) {
  const textoActivas = textoContador(resumen.activas, resumen.completo);
  const textoPorCompletar = textoContador(resumen.porCompletar, resumen.completo);
  const mes = nombreMes(resumen.mes.periodo);
  const totalTexto = formatearMxn(resumen.mes.totalCotizado);
  const etiquetaMes =
    resumen.mes.cotizaciones === 1
      ? "1 cotización este mes"
      : `${resumen.mes.cotizaciones} cotizaciones este mes`;

  return (
    <section aria-label="Resumen de cotizaciones" className="space-y-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={onSeleccionarActivas}
          aria-label={`${textoActivas} cotizaciones activas, ver`}
          className={CLASE_TARJETA}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">
              Activas
            </span>
            <FileText className="h-5 w-5 text-marca-azul" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-marca-marino">
            {textoActivas} activas
          </p>
        </button>

        <button
          type="button"
          onClick={onSeleccionarPorCompletar}
          aria-label={`${textoPorCompletar} cotizaciones por completar, ver`}
          className={CLASE_TARJETA}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">
              Pendientes
            </span>
            <AlertCircle className="h-5 w-5 text-alerta" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-marca-marino">
            {textoPorCompletar} por completar
          </p>
        </button>

        <button
          type="button"
          onClick={onSeleccionarMes}
          aria-label={`${totalTexto} cotizado en ${mes}, ${etiquetaMes}, ver`}
          className={CLASE_TARJETA}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">
              Mes en curso
            </span>
            <Calendar className="h-5 w-5 text-marca-azul" aria-hidden="true" />
          </div>
          <div className="mt-2">
            <p className="text-lg font-bold tabular-nums text-marca-marino">
              {totalTexto} cotizado en {mes}
            </p>
            <p className="mt-0.5 text-xs text-texto-secundario">{etiquetaMes}</p>
          </div>
        </button>
      </div>

      {!resumen.completo ? (
        <p className="text-xs font-medium text-texto-secundario">Conteo parcial</p>
      ) : null}
    </section>
  );
}
