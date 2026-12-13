"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { Boton, Insignia } from "@/shared/ui";
import {
  ETIQUETAS_TIPO_PIEZA,
  type EstadoPartida,
  type Partida,
  type PartidaEntrada,
} from "../domain/modelos";
import type { OpcionesCatalogo } from "../domain/catalogo";
import { formatearMedida, formatearMxn } from "../domain/reglas";
import { PartidaEditable } from "./PartidaEditable";
import { PreguntasAclaratorias } from "./PreguntasAclaratorias";

export interface TablaPartidasProps {
  partidas: Partida[];
  guardando: boolean;
  deshabilitarGuardar?: boolean;
  onActualizarPartidas: (partidas: PartidaEntrada[]) => Promise<boolean>;
  catalogo?: OpcionesCatalogo;
}

function insigniaPorEstado(estado: EstadoPartida) {
  if (estado === "completa") {
    return { tono: "exito" as const, texto: "Completa" };
  }
  if (estado === "incompleta") {
    return { tono: "alerta" as const, texto: "Incompleta" };
  }
  return { tono: "peligro" as const, texto: "Sin precio" };
}

function estiloTarjetaPorEstado(estado: EstadoPartida): string {
  if (estado === "incompleta") {
    return "border-amber-300 bg-amber-50/30";
  }
  if (estado === "sin_precio") {
    return "border-red-300 bg-red-50/30";
  }
  return "border-slate-200 bg-white";
}

function aPartidaEntrada(p: Partida): PartidaEntrada {
  return {
    id: p.id,
    tipoPieza: p.tipoPieza,
    anchoMm: p.anchoMm,
    altoMm: p.altoMm,
    cantidad: p.cantidad,
    lineaAluminio: p.lineaAluminio,
    acabado: p.acabado,
    vidrio: p.vidrio,
    notas: p.notas,
  };
}

export function TablaPartidas({
  partidas,
  guardando,
  deshabilitarGuardar = false,
  onActualizarPartidas,
  catalogo,
}: Readonly<TablaPartidasProps>) {
  const [editandoId, setEditandoId] = useState<string | null>(null);

  async function manejarGuardarPartida(partidaId: string, modificada: PartidaEntrada) {
    const nuevas = partidas.map((p) => (p.id === partidaId ? modificada : aPartidaEntrada(p)));
    const ok = await onActualizarPartidas(nuevas);
    if (ok) {
      setEditandoId(null);
    }
  }

  return (
    <section aria-label="Partidas de la cotización" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          Partidas ({partidas.length})
        </h2>
      </div>

      <ul className="space-y-3">
        {partidas.map((partida) => {
          const insignia = insigniaPorEstado(partida.estado);
          const enEdicion = editandoId === partida.id;

          return (
            <li
              key={partida.id}
              data-estado={partida.estado}
              className={`rounded-xl border p-4 shadow-xs ${estiloTarjetaPorEstado(partida.estado)}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {ETIQUETAS_TIPO_PIEZA[partida.tipoPieza]}
                    </h3>
                    <Insignia tono={insignia.tono} texto={insignia.texto} />
                  </div>
                  <p className="text-sm text-slate-700">
                    Cantidad: <strong className="font-semibold">{partida.cantidad}</strong> ·{" "}
                    Medidas:{" "}
                    <strong className="font-semibold">
                      {formatearMedida(partida.anchoMm)} × {formatearMedida(partida.altoMm)}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="block text-xs text-slate-600">Importe</span>
                    <span className="text-lg font-bold tabular-nums text-slate-900">
                      {formatearMxn(partida.importe)}
                    </span>
                  </div>

                  {!enEdicion ? (
                    <Boton
                      variante="secundario"
                      disabled={guardando}
                      onClick={() => setEditandoId(partida.id)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      <span>{partida.estado === "incompleta" ? "Completar" : "Editar"}</span>
                    </Boton>
                  ) : null}
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-200/80 pt-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
                <div>
                  <dt className="text-xs text-slate-600">Línea</dt>
                  <dd className="font-medium text-slate-900">
                    {partida.lineaAluminio ?? "Sin definir"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-600">Acabado</dt>
                  <dd className="font-medium text-slate-900">
                    {partida.acabado ?? "Sin definir"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-600">Vidrio</dt>
                  <dd className="font-medium text-slate-900">
                    {partida.vidrio ?? "Sin definir"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-600">Área vidrio</dt>
                  <dd className="font-medium tabular-nums text-slate-900">
                    {partida.areaVidrioM2 !== null ? `${partida.areaVidrioM2.toFixed(2)} m²` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-600">Perfil</dt>
                  <dd className="font-medium tabular-nums text-slate-900">
                    {partida.metrosLinealesPerfil !== null
                      ? `${partida.metrosLinealesPerfil.toFixed(2)} ml`
                      : "—"}
                  </dd>
                </div>
              </dl>

              {partida.notas ? (
                <p className="mt-2 text-xs text-slate-600">Notas: {partida.notas}</p>
              ) : null}

              <PreguntasAclaratorias
                estado={partida.estado}
                preguntas={partida.preguntas}
                materialesFaltantes={partida.materialesFaltantes}
              />

              {enEdicion ? (
                <PartidaEditable
                  partida={partida}
                  guardando={guardando}
                  deshabilitarGuardar={deshabilitarGuardar}
                  onGuardar={(entrada) => manejarGuardarPartida(partida.id, entrada)}
                  onCancelar={() => setEditandoId(null)}
                  catalogo={catalogo}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
