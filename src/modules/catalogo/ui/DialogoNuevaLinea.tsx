"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Result } from "@/shared/core/result";
import { Boton, Campo } from "@/shared/ui";
import type { AcabadoBorradorLinea } from "../application/casosUso";
import type { ResultadoAcabadoCreado } from "../domain/modelos";
import { MAX_ACABADOS_POR_LINEA } from "../domain/reglas";
import { DialogoBase } from "./DialogoBase";

interface FilaAcabado {
  id: number;
  acabado: string;
  precioTexto: string;
  error?: string;
}

export interface DialogoNuevaLineaProps {
  lineaFija?: string;
  onCrearLinea: (
    linea: string,
    acabados: readonly AcabadoBorradorLinea[],
  ) => Promise<Result<ResultadoAcabadoCreado[]>>;
  onCerrar: () => void;
}

export function DialogoNuevaLinea({
  lineaFija,
  onCrearLinea,
  onCerrar,
}: Readonly<DialogoNuevaLineaProps>) {
  const [linea, setLinea] = useState(lineaFija ?? "");
  const [siguienteId, setSiguienteId] = useState(2);
  const [filas, setFilas] = useState<FilaAcabado[]>([{ id: 1, acabado: "", precioTexto: "" }]);
  const [creados, setCreados] = useState<string[]>([]);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const esAgregarAcabado = Boolean(lineaFija);

  function agregarFila() {
    if (filas.length >= MAX_ACABADOS_POR_LINEA) {
      return;
    }
    setFilas((prev) => [...prev, { id: siguienteId, acabado: "", precioTexto: "" }]);
    setSiguienteId((n) => n + 1);
  }

  function quitarFila(id: number) {
    if (filas.length <= 1) {
      return;
    }
    setFilas((prev) => prev.filter((f) => f.id !== id));
  }

  function actualizarFila(id: number, campo: "acabado" | "precioTexto", valor: string) {
    setFilas((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [campo]: valor, error: undefined } : f)),
    );
  }

  async function manejarSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorGeneral(null);
    setGuardando(true);
    const res = await onCrearLinea(
      linea,
      filas.map((f) => ({ acabado: f.acabado, precioTexto: f.precioTexto })),
    );
    setGuardando(false);

    if (!res.ok) {
      setErrorGeneral(res.error.mensaje);
      return;
    }

    const exitosos = res.valor.filter((r) => r.ok).map((r) => r.acabado);
    const fallidos = res.valor.filter((r) => !r.ok);

    if (fallidos.length === 0) {
      onCerrar();
      return;
    }

    if (exitosos.length > 0) {
      setCreados((prev) => [...prev, ...exitosos]);
    }

    let idCursor = siguienteId;
    const filasPendientes: FilaAcabado[] = fallidos.map((item) => ({
      id: idCursor++,
      acabado: item.acabado,
      precioTexto: item.precioTexto,
      error: item.mensajeError,
    }));
    setSiguienteId(idCursor);
    setFilas(filasPendientes);
  }

  return (
    <DialogoBase
      titulo={esAgregarAcabado ? `Agregar acabado a ${lineaFija}` : "Nueva línea de aluminio"}
      onCerrar={onCerrar}
    >
      <form onSubmit={manejarSubmit} noValidate className="space-y-4">
        {!esAgregarAcabado ? (
          <Campo id="nueva-linea-nombre" etiqueta="Nombre de la línea">
            <input
              id="nueva-linea-nombre"
              type="text"
              maxLength={40}
              value={linea}
              disabled={guardando}
              onChange={(e) => {
                setLinea(e.target.value);
                if (errorGeneral) setErrorGeneral(null);
              }}
              placeholder="Ej. Eurovent 35"
              className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
            />
          </Campo>
        ) : null}

        {creados.length > 0 ? (
          <div
            role="status"
            className="rounded-lg border border-exito/40 bg-exito/10 px-3 py-2 text-xs font-medium text-exito"
          >
            Creados correctamente: {creados.join(", ")}. Corrige los acabados con error para
            reintentar.
          </div>
        ) : null}

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-marca-marino">Acabados (1 a 10)</span>
            {filas.length < MAX_ACABADOS_POR_LINEA ? (
              <button
                type="button"
                disabled={guardando}
                onClick={agregarFila}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-marca-azul hover:bg-marca-azul-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Agregar otro acabado</span>
              </button>
            ) : null}
          </div>

          {filas.map((fila, indice) => (
            <div key={fila.id} className="space-y-1.5 rounded-lg border border-borde bg-fondo p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px_auto] sm:items-end">
                <Campo id={`acabado-${fila.id}`} etiqueta={`Acabado ${indice + 1}`}>
                  <input
                    id={`acabado-${fila.id}`}
                    type="text"
                    maxLength={40}
                    value={fila.acabado}
                    disabled={guardando}
                    onChange={(e) => actualizarFila(fila.id, "acabado", e.target.value)}
                    placeholder="Ej. Natural"
                    className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
                  />
                </Campo>

                <Campo id={`precio-ml-${fila.id}`} etiqueta="Precio por ml">
                  <input
                    id={`precio-ml-${fila.id}`}
                    type="text"
                    inputMode="decimal"
                    value={fila.precioTexto}
                    disabled={guardando}
                    onChange={(e) => actualizarFila(fila.id, "precioTexto", e.target.value)}
                    placeholder="Ej. 310.00"
                    className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
                  />
                </Campo>

                {filas.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Quitar acabado ${indice + 1}`}
                    disabled={guardando}
                    onClick={() => quitarFila(fila.id)}
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-texto-secundario hover:bg-superficie hover:text-peligro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {fila.error ? (
                <p role="alert" className="text-xs font-medium text-peligro">
                  {fila.error}
                </p>
              ) : null}
            </div>
          ))}
        </div>

        {errorGeneral ? (
          <p role="alert" className="text-sm font-medium text-peligro">
            {errorGeneral}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Boton variante="secundario" disabled={guardando} onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" variante="primario" cargando={guardando}>
            {esAgregarAcabado ? "Guardar acabados" : "Crear línea"}
          </Boton>
        </div>
      </form>
    </DialogoBase>
  );
}
