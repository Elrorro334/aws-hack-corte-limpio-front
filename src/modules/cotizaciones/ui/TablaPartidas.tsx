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
  soloLectura?: boolean;
  partidasResaltadas?: ReadonlySet<string>;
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
    return "border-alerta/50 bg-alerta/5";
  }
  if (estado === "sin_precio") {
    return "border-peligro/40 bg-peligro/5";
  }
  return "border-borde bg-superficie";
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
  soloLectura = false,
  partidasResaltadas,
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
        <h2 className="text-base font-semibold text-marca-marino">
          Partidas ({partidas.length})
        </h2>
      </div>

      <ul className="space-y-3">
        {partidas.map((partida) => {
          const insignia = insigniaPorEstado(partida.estado);
          const enEdicion = editandoId === partida.id;
          const resaltada = Boolean(partidasResaltadas?.has(partida.id));

          return (
            <li
              key={partida.id}
              id={`partida-${partida.id}`}
              tabIndex={-1}
              data-estado={partida.estado}
              data-resaltada={resaltada ? "true" : undefined}
              className={`rounded-xl border p-4 shadow-xs transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul ${
                resaltada
                  ? "border-marca-azul bg-marca-azul-suave/40 ring-2 ring-marca-azul"
                  : estiloTarjetaPorEstado(partida.estado)
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-marca-marino">
                      {ETIQUETAS_TIPO_PIEZA[partida.tipoPieza]}
                    </h3>
                    <Insignia tono={insignia.tono} texto={insignia.texto} />
                  </div>
                  <p className="text-sm text-texto-secundario">
                    Cantidad: <strong className="font-semibold text-texto">{partida.cantidad}</strong> ·{" "}
                    Medidas:{" "}
                    <strong className="font-semibold text-texto">
                      {formatearMedida(partida.anchoMm)} × {formatearMedida(partida.altoMm)}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="block text-xs text-texto-secundario">Importe</span>
                    <span className="text-lg font-bold tabular-nums text-marca-marino">
                      {formatearMxn(partida.importe)}
                    </span>
                  </div>

                  {!soloLectura && !enEdicion ? (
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

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-borde pt-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
                <div>
                  <dt className="text-xs text-texto-secundario">Línea</dt>
                  <dd className="font-medium text-texto">
                    {partida.lineaAluminio ?? "Sin definir"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-texto-secundario">Acabado</dt>
                  <dd className="font-medium text-texto">
                    {partida.acabado ?? "Sin definir"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-texto-secundario">Vidrio</dt>
                  <dd className="font-medium text-texto">
                    {partida.vidrio ?? "Sin definir"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-texto-secundario">Área vidrio</dt>
                  <dd className="font-medium tabular-nums text-texto">
                    {partida.areaVidrioM2 !== null ? `${partida.areaVidrioM2.toFixed(2)} m²` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-texto-secundario">Perfil</dt>
                  <dd className="font-medium tabular-nums text-texto">
                    {partida.metrosLinealesPerfil !== null
                      ? `${partida.metrosLinealesPerfil.toFixed(2)} ml`
                      : "—"}
                  </dd>
                </div>
              </dl>

              {partida.notas ? (
                <p className="mt-2 text-xs text-texto-secundario">Notas: {partida.notas}</p>
              ) : null}

              <PreguntasAclaratorias
                estado={partida.estado}
                preguntas={partida.preguntas}
                materialesFaltantes={partida.materialesFaltantes}
              />

              {!soloLectura && enEdicion ? (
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
