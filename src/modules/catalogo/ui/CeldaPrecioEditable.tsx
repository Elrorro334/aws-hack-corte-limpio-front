"use client";

import { Loader2, Pencil } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { formatearMxn } from "@/shared/core/moneda";
import type { OrigenMaterial } from "../domain/modelos";
import { interpretarPrecio } from "../domain/reglas";

export interface CeldaPrecioEditableProps {
  nombre: string;
  precioUnitario: number;
  origen: OrigenMaterial;
  precioBase?: number;
  guardando: boolean;
  onGuardar: (precioTexto: string) => Promise<string | null>;
}

export function CeldaPrecioEditable({
  nombre,
  precioUnitario,
  origen,
  precioBase,
  guardando,
  onGuardar,
}: Readonly<CeldaPrecioEditableProps>) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelandoRef = useRef(false);

  useEffect(() => {
    if (editando) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editando]);

  function iniciarEdicion() {
    if (guardando) {
      return;
    }
    setValor(String(precioUnitario));
    setError(null);
    cancelandoRef.current = false;
    setEditando(true);
  }

  function cancelar() {
    cancelandoRef.current = true;
    setError(null);
    setEditando(false);
  }

  async function confirmar() {
    if (cancelandoRef.current || !editando) {
      return;
    }
    const validado = interpretarPrecio(valor);
    if (!validado.ok) {
      setError(validado.error.mensaje);
      return;
    }
    setError(null);
    const errorApi = await onGuardar(valor);
    if (errorApi) {
      setError(errorApi);
      return;
    }
    setEditando(false);
  }

  function manejarTecla(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === "Escape") {
      evento.preventDefault();
      cancelar();
      return;
    }
    if (evento.key === "Enter") {
      evento.preventDefault();
      void confirmar();
    }
  }

  if (editando) {
    return (
      <div className="space-y-1">
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          aria-label={`Nuevo precio de ${nombre}`}
          aria-invalid={Boolean(error)}
          disabled={guardando}
          value={valor}
          onChange={(e) => {
            setValor(e.target.value);
            if (error) {
              setError(null);
            }
          }}
          onKeyDown={manejarTecla}
          onBlur={() => {
            void confirmar();
          }}
          className="min-h-[44px] w-32 rounded-lg border border-marca-azul bg-superficie px-2.5 py-1.5 text-base font-semibold tabular-nums text-marca-marino focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
        />
        {error ? (
          <p role="alert" className="text-xs font-medium text-peligro">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={guardando}
        aria-label={`Editar precio de ${nombre}`}
        onClick={iniciarEdicion}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-left font-semibold tabular-nums text-marca-marino transition-colors duration-200 motion-reduce:transition-none hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{formatearMxn(precioUnitario)}</span>
        {guardando ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-marca-azul" aria-hidden="true" />
        ) : (
          <Pencil className="h-3.5 w-3.5 text-texto-secundario" aria-hidden="true" />
        )}
      </button>
      {origen === "ajustado" && precioBase !== undefined ? (
        <span className="text-xs tabular-nums text-texto-secundario line-through">
          {formatearMxn(precioBase)}
        </span>
      ) : null}
    </div>
  );
}
