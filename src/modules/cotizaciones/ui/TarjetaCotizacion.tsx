import Link from "next/link";
import type { ReactNode } from "react";
import { Insignia } from "@/shared/ui";
import type { ResumenCotizacion } from "../domain/modelos";
import {
  formatearFechaAbsoluta,
  formatearFechaRelativa,
  formatearMxn,
  textoPendientes,
} from "../domain/reglas";

export interface TarjetaCotizacionProps {
  resumen: ResumenCotizacion;
  ahora?: Date;
  accion?: ReactNode;
  enlaceRef?: (elemento: HTMLAnchorElement | null) => void;
}

export function TarjetaCotizacion({
  resumen,
  ahora,
  accion,
  enlaceRef,
}: Readonly<TarjetaCotizacionProps>) {
  const cliente = resumen.cliente ?? "Sin cliente";
  const fechaRelativa = formatearFechaRelativa(resumen.creadaEn, ahora);
  const fechaAbsoluta = formatearFechaAbsoluta(resumen.creadaEn);
  const pendientes = textoPendientes(resumen.partidasPendientes);
  const etiquetaPartidas =
    resumen.numeroPartidas === 1 ? "1 partida" : `${resumen.numeroPartidas} partidas`;

  return (
    <article className="rounded-xl border border-borde bg-superficie p-4 shadow-sm transition-colors duration-200 motion-reduce:transition-none hover:border-marca-azul/50 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <Link
          ref={enlaceRef}
          href={`/cotizaciones/${resumen.id}`}
          className="block min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="truncate text-base font-semibold text-marca-marino">{cliente}</h2>
            <p className="text-lg font-bold tabular-nums text-marca-marino">
              {formatearMxn(resumen.total)}
            </p>
          </div>

          <p className="mt-1.5 line-clamp-2 break-words text-sm text-texto">
            {resumen.descripcionCorta}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-texto-secundario">
            <span>{etiquetaPartidas}</span>
            <time dateTime={resumen.creadaEn} title={fechaAbsoluta}>
              {fechaRelativa} · {fechaAbsoluta}
            </time>
            {pendientes ? <Insignia tono="alerta" texto={pendientes} /> : null}
          </div>
        </Link>

        {accion ? <div className="shrink-0 sm:pl-2">{accion}</div> : null}
      </div>
    </article>
  );
}
