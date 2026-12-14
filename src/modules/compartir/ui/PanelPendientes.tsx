"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, X } from "lucide-react";
import type { PendienteCompartir } from "@/shared/core/result";

export interface PanelPendientesProps {
  cotizacionId: string;
  pendientes: ReadonlyArray<PendienteCompartir>;
  ordenPartidas: ReadonlyArray<string>;
  onEnfocarCliente: () => void;
  onEnfocarPartida: (partidaId: string) => void;
  onCerrar: () => void;
}

export function PanelPendientes({
  cotizacionId,
  pendientes,
  ordenPartidas,
  onEnfocarCliente,
  onEnfocarPartida,
  onCerrar,
}: Readonly<PanelPendientesProps>) {
  if (pendientes.length === 0) {
    return null;
  }

  const volver = encodeURIComponent(`/cotizaciones/${cotizacionId}`);

  function numeroPartida(partidaId?: string): number {
    if (!partidaId) return 1;
    const idx = ordenPartidas.indexOf(partidaId);
    return idx >= 0 ? idx + 1 : 1;
  }

  return (
    <section
      aria-label="Requisitos pendientes para compartir"
      className="rounded-xl border border-alerta/40 bg-alerta-suave p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 shrink-0 text-alerta" aria-hidden="true" />
          <h2 className="text-sm font-bold text-marca-marino">Para compartir falta:</h2>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar lista de pendientes"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-texto-secundario hover:bg-superficie/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <ul className="mt-2 space-y-2">
        {pendientes.map((pendiente, indice) => {
          const clave = `${pendiente.tipo}-${pendiente.partidaId ?? indice}`;

          if (pendiente.tipo === "falta_perfil_taller") {
            return (
              <li key={clave} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-texto">Faltan los datos de tu taller.</span>
                <Link
                  href={`/perfil?volver=${volver}`}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-superficie px-3 py-1.5 text-xs font-semibold text-marca-azul shadow-2xs hover:bg-marca-azul-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                >
                  <span>Completar datos del taller</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            );
          }

          if (pendiente.tipo === "falta_cliente") {
            return (
              <li key={clave} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-texto">Falta el nombre del cliente.</span>
                <button
                  type="button"
                  onClick={() => {
                    onCerrar();
                    onEnfocarCliente();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-superficie px-3 py-1.5 text-xs font-semibold text-marca-azul shadow-2xs hover:bg-marca-azul-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                >
                  <span>Agregar nombre del cliente</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          }

          if (pendiente.tipo === "sin_partidas") {
            return (
              <li key={clave} className="text-sm text-texto">
                La cotización no tiene partidas para compartir.
              </li>
            );
          }

          const num = numeroPartida(pendiente.partidaId);
          const etiqueta =
            pendiente.tipo === "partida_incompleta"
              ? `Completar partida ${num}`
              : `Revisar precio de la partida ${num}`;
          const descripcion =
            pendiente.tipo === "partida_incompleta"
              ? `La partida ${num} tiene datos pendientes.`
              : `La partida ${num} tiene materiales sin precio.`;

          return (
            <li key={clave} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-texto">{descripcion}</span>
              {pendiente.partidaId ? (
                <button
                  type="button"
                  onClick={() => {
                    onCerrar();
                    onEnfocarPartida(pendiente.partidaId!);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-superficie px-3 py-1.5 text-xs font-semibold text-marca-azul shadow-2xs hover:bg-marca-azul-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                >
                  <span>{etiqueta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
