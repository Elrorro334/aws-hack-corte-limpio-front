"use client";

import { Save, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Boton, Campo } from "@/shared/ui";
import { lineaSinAcabado, type OpcionCatalogo, type OpcionesCatalogo } from "../domain/catalogo";
import {
  ETIQUETAS_TIPO_PIEZA,
  TIPOS_PIEZA,
  type Partida,
  type PartidaEntrada,
  type TipoPieza,
} from "../domain/modelos";
import { metrosAMilimetros, milimetrosAMetrosTexto } from "../domain/reglas";

export interface PartidaEditableProps {
  partida: Partida;
  guardando: boolean;
  deshabilitarGuardar?: boolean;
  onGuardar: (entrada: PartidaEntrada) => Promise<void>;
  onCancelar: () => void;
  catalogo?: OpcionesCatalogo;
}

const CATALOGO_VACIO: OpcionesCatalogo = { lineas: [], acabadosPorLinea: {}, vidrios: [] };

const CLASE_CONTROL =
  "min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20";

function conValorActual(opciones: OpcionCatalogo[], valor: string): OpcionCatalogo[] {
  if (valor === "" || opciones.some((o) => o.valor === valor)) {
    return opciones;
  }
  return [...opciones, { valor, etiqueta: `${valor} (fuera del catálogo)` }];
}

interface SelectorCatalogoProps {
  id: string;
  valor: string;
  opciones: OpcionCatalogo[];
  deshabilitado: boolean;
  onCambiar: (valor: string) => void;
}

function SelectorCatalogo({ id, valor, opciones, deshabilitado, onCambiar }: Readonly<SelectorCatalogoProps>) {
  return (
    <select
      id={id}
      value={valor}
      disabled={deshabilitado}
      onChange={(e) => onCambiar(e.target.value)}
      className={CLASE_CONTROL}
    >
      <option value="">Sin especificar</option>
      {conValorActual(opciones, valor).map((opcion) => (
        <option key={opcion.valor} value={opcion.valor}>
          {opcion.etiqueta}
        </option>
      ))}
    </select>
  );
}

function opcionalTexto(valor: string): string | null {
  const limpio = valor.trim();
  return limpio.length > 0 ? limpio : null;
}

export function PartidaEditable({
  partida,
  guardando,
  deshabilitarGuardar = false,
  onGuardar,
  onCancelar,
  catalogo = CATALOGO_VACIO,
}: Readonly<PartidaEditableProps>) {
  const [tipoPieza, setTipoPieza] = useState<TipoPieza>(partida.tipoPieza);
  const [anchoMetros, setAnchoMetros] = useState(() => milimetrosAMetrosTexto(partida.anchoMm));
  const [altoMetros, setAltoMetros] = useState(() => milimetrosAMetrosTexto(partida.altoMm));
  const [cantidad, setCantidad] = useState(() => String(partida.cantidad));
  const [lineaAluminio, setLineaAluminio] = useState(() =>
    catalogo.lineas.length > 0 ? lineaSinAcabado(partida.lineaAluminio, partida.acabado) : (partida.lineaAluminio ?? ""),
  );
  const [acabado, setAcabado] = useState(partida.acabado ?? "");
  const [vidrio, setVidrio] = useState(partida.vidrio ?? "");
  const [notas, setNotas] = useState(partida.notas ?? "");
  const [errorCantidad, setErrorCantidad] = useState<string | null>(null);
  const usarCombosPerfil = catalogo.lineas.length > 0;
  const usarComboVidrio = catalogo.vidrios.length > 0;
  const acabadosDeLinea = catalogo.acabadosPorLinea[lineaAluminio] ?? [];

  function cambiarLinea(nueva: string) {
    setLineaAluminio(nueva);
    const disponibles = catalogo.acabadosPorLinea[nueva] ?? [];
    if (!disponibles.some((o) => o.valor === acabado)) {
      setAcabado(disponibles.length === 1 ? disponibles[0].valor : "");
    }
  }

  async function manejarSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const cantNum = Number.parseInt(cantidad, 10);
    if (!Number.isInteger(cantNum) || cantNum < 1) {
      setErrorCantidad("La cantidad debe ser al menos 1.");
      return;
    }

    setErrorCantidad(null);
    await onGuardar({
      id: partida.id,
      tipoPieza,
      anchoMm: metrosAMilimetros(anchoMetros),
      altoMm: metrosAMilimetros(altoMetros),
      cantidad: cantNum,
      lineaAluminio: opcionalTexto(lineaAluminio),
      acabado: opcionalTexto(acabado),
      vidrio: opcionalTexto(vidrio),
      notas: opcionalTexto(notas),
    });
  }

  return (
    <form
      onSubmit={manejarSubmit}
      noValidate
      className="mt-4 space-y-4 border-t border-slate-200 pt-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Campo id={`tipo-${partida.id}`} etiqueta="Tipo de pieza">
          <select
            id={`tipo-${partida.id}`}
            value={tipoPieza}
            disabled={guardando}
            onChange={(e) => setTipoPieza(e.target.value as TipoPieza)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            {TIPOS_PIEZA.map((tipo) => (
              <option key={tipo} value={tipo}>
                {ETIQUETAS_TIPO_PIEZA[tipo]}
              </option>
            ))}
          </select>
        </Campo>

        <Campo id={`ancho-${partida.id}`} etiqueta="Ancho (m)">
          <input
            id={`ancho-${partida.id}`}
            type="number"
            step="0.01"
            min="0.01"
            value={anchoMetros}
            disabled={guardando}
            onChange={(e) => setAnchoMetros(e.target.value)}
            placeholder="Ej. 1.50"
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </Campo>

        <Campo id={`alto-${partida.id}`} etiqueta="Alto (m)">
          <input
            id={`alto-${partida.id}`}
            type="number"
            step="0.01"
            min="0.01"
            value={altoMetros}
            disabled={guardando}
            onChange={(e) => setAltoMetros(e.target.value)}
            placeholder="Ej. 1.20"
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </Campo>

        <Campo id={`cantidad-${partida.id}`} etiqueta="Cantidad" error={errorCantidad}>
          <input
            id={`cantidad-${partida.id}`}
            type="number"
            min="1"
            step="1"
            value={cantidad}
            disabled={guardando}
            onChange={(e) => setCantidad(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </Campo>

        <Campo id={`linea-${partida.id}`} etiqueta="Línea de aluminio">
          {usarCombosPerfil ? (
            <SelectorCatalogo
              id={`linea-${partida.id}`}
              valor={lineaAluminio}
              opciones={catalogo.lineas}
              deshabilitado={guardando}
              onCambiar={cambiarLinea}
            />
          ) : (
            <input
              id={`linea-${partida.id}`}
              type="text"
              value={lineaAluminio}
              disabled={guardando}
              onChange={(e) => setLineaAluminio(e.target.value)}
              placeholder="Ej. linea_2"
              className={CLASE_CONTROL}
            />
          )}
        </Campo>

        <Campo id={`acabado-${partida.id}`} etiqueta="Acabado">
          {usarCombosPerfil ? (
            <SelectorCatalogo
              id={`acabado-${partida.id}`}
              valor={acabado}
              opciones={acabadosDeLinea}
              deshabilitado={guardando}
              onCambiar={setAcabado}
            />
          ) : (
            <input
              id={`acabado-${partida.id}`}
              type="text"
              value={acabado}
              disabled={guardando}
              onChange={(e) => setAcabado(e.target.value)}
              placeholder="Ej. natural"
              className={CLASE_CONTROL}
            />
          )}
        </Campo>

        <Campo id={`vidrio-${partida.id}`} etiqueta="Vidrio">
          {usarComboVidrio ? (
            <SelectorCatalogo
              id={`vidrio-${partida.id}`}
              valor={vidrio}
              opciones={catalogo.vidrios}
              deshabilitado={guardando}
              onCambiar={setVidrio}
            />
          ) : (
            <input
              id={`vidrio-${partida.id}`}
              type="text"
              value={vidrio}
              disabled={guardando}
              onChange={(e) => setVidrio(e.target.value)}
              placeholder="Ej. claro_6mm"
              className={CLASE_CONTROL}
            />
          )}
        </Campo>

        <Campo id={`notas-${partida.id}`} etiqueta="Notas" opcional>
          <input
            id={`notas-${partida.id}`}
            type="text"
            maxLength={500}
            value={notas}
            disabled={guardando}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Observaciones"
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </Campo>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Boton variante="secundario" disabled={guardando} onClick={onCancelar}>
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Cancelar</span>
        </Boton>
        <Boton type="submit" cargando={guardando} disabled={deshabilitarGuardar}>
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>Guardar y recalcular</span>
        </Boton>
      </div>
    </form>
  );
}
