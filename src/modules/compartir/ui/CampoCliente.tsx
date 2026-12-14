"use client";

import { Check, Pencil, UserPlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Boton } from "@/shared/ui";

export interface CampoClienteProps {
  cliente: string | null;
  soloLectura?: boolean;
  solicitudEdicion?: number;
  onGuardar: (cliente: string) => Promise<string | null>;
}

export function CampoCliente({
  cliente,
  soloLectura = false,
  solicitudEdicion = 0,
  onGuardar,
}: Readonly<CampoClienteProps>) {
  const [editandoLocal, setEditandoLocal] = useState(false);
  const [solicitudAtendida, setSolicitudAtendida] = useState(0);
  const [valor, setValor] = useState(cliente ?? "");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const editando = !soloLectura && (editandoLocal || solicitudEdicion > solicitudAtendida);

  useEffect(() => {
    if (editando) {
      inputRef.current?.focus();
    }
  }, [editando]);

  function abrirEdicion() {
    setValor(cliente ?? "");
    setError(null);
    setEditandoLocal(true);
  }

  function cerrarEdicion() {
    setEditandoLocal(false);
    setSolicitudAtendida(solicitudEdicion);
    setError(null);
  }

  async function manejarSubmit(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const limpio = valor.trim();
    if (limpio.length === 0 || limpio.length > 120) {
      setError("Escribe el nombre del cliente (1 a 120 caracteres).");
      return;
    }

    setError(null);
    setGuardando(true);
    const mensajeError = await onGuardar(limpio);
    setGuardando(false);

    if (mensajeError) {
      setError(mensajeError);
      return;
    }
    cerrarEdicion();
  }

  if (editando) {
    return (
      <form onSubmit={manejarSubmit} className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="campo-cliente-cotizacion" className="text-sm font-semibold text-texto">
            Cliente:
          </label>
          <input
            ref={inputRef}
            id="campo-cliente-cotizacion"
            type="text"
            maxLength={120}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="Nombre del cliente"
            className="min-h-[44px] flex-1 rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
          />
          <Boton type="submit" disabled={guardando}>
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{guardando ? "Guardando..." : "Guardar"}</span>
          </Boton>
          <Boton
            type="button"
            variante="secundario"
            disabled={guardando}
            onClick={cerrarEdicion}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Cancelar</span>
          </Boton>
        </div>
        {error ? (
          <p role="alert" className="text-xs font-medium text-peligro">
            {error}
          </p>
        ) : null}
      </form>
    );
  }

  if (cliente) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-texto-secundario">
          <span className="font-semibold text-texto">Cliente:</span> {cliente}
        </p>
        {!soloLectura ? (
          <button
            type="button"
            onClick={abrirEdicion}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-marca-azul transition-colors hover:bg-marca-azul-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Editar</span>
          </button>
        ) : null}
      </div>
    );
  }

  if (soloLectura) {
    return null;
  }

  return (
    <div>
      <button
        type="button"
        onClick={abrirEdicion}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-dashed border-marca-azul/50 bg-marca-azul-suave/50 px-3 py-2 text-sm font-semibold text-marca-azul transition-colors hover:bg-marca-azul-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
      >
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        <span>Agregar nombre del cliente</span>
      </button>
    </div>
  );
}
