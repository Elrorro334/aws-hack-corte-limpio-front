"use client";

import { useState, type FormEvent } from "react";
import { Boton, Campo } from "@/shared/ui";
import { DialogoBase } from "./DialogoBase";

export interface DialogoRenombrarProps {
  titulo: string;
  etiqueta: string;
  valorInicial: string;
  onGuardar: (texto: string) => Promise<string | null>;
  onCerrar: () => void;
}

export function DialogoRenombrar({
  titulo,
  etiqueta,
  valorInicial,
  onGuardar,
  onCerrar,
}: Readonly<DialogoRenombrarProps>) {
  const [texto, setTexto] = useState(valorInicial);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function manejarSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (texto.trim() === valorInicial) {
      onCerrar();
      return;
    }
    setError(null);
    setGuardando(true);
    const mensaje = await onGuardar(texto);
    setGuardando(false);
    if (mensaje) {
      setError(mensaje);
      return;
    }
    onCerrar();
  }

  return (
    <DialogoBase titulo={titulo} onCerrar={onCerrar}>
      <form onSubmit={manejarSubmit} noValidate className="space-y-4">
        <Campo id="renombrar-texto" etiqueta={etiqueta}>
          <input
            id="renombrar-texto"
            type="text"
            maxLength={40}
            value={texto}
            disabled={guardando}
            onChange={(e) => {
              setTexto(e.target.value);
              setError(null);
            }}
            className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
          />
        </Campo>

        {error ? (
          <p role="alert" className="text-sm font-medium text-peligro">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Boton variante="secundario" disabled={guardando} onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit" variante="primario" cargando={guardando}>
            Guardar nombre
          </Boton>
        </div>
      </form>
    </DialogoBase>
  );
}
