"use client";

import { useState, type FormEvent } from "react";
import { Boton, Campo } from "@/shared/ui";
import type { Result } from "@/shared/core/result";
import type { MaterialPersonal } from "../domain/modelos";
import { DialogoBase } from "./DialogoBase";

export interface DialogoNuevoVidrioProps {
  onCrear: (nombre: string, precioTexto: string) => Promise<Result<MaterialPersonal>>;
  onCerrar: () => void;
}

export function DialogoNuevoVidrio({ onCrear, onCerrar }: Readonly<DialogoNuevoVidrioProps>) {
  const [nombre, setNombre] = useState("");
  const [precioTexto, setPrecioTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setGuardando(true);
    const res = await onCrear(nombre, precioTexto);
    setGuardando(false);
    if (!res.ok) {
      setError(res.error.mensaje);
      return;
    }
    onCerrar();
  }

  return (
    <DialogoBase titulo="Nuevo vidrio" onCerrar={onCerrar}>
      <form onSubmit={manejarSubmit} noValidate className="space-y-4">
        <Campo id="nuevo-vidrio-nombre" etiqueta="Nombre del vidrio">
          <input
            id="nuevo-vidrio-nombre"
            type="text"
            maxLength={60}
            value={nombre}
            disabled={guardando}
            onChange={(e) => {
              setNombre(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Ej. Templado 10 mm claro"
            className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
          />
        </Campo>

        <Campo id="nuevo-vidrio-precio" etiqueta="Precio por m² (MXN)">
          <input
            id="nuevo-vidrio-precio"
            type="text"
            inputMode="decimal"
            value={precioTexto}
            disabled={guardando}
            onChange={(e) => {
              setPrecioTexto(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Ej. 680.00"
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
            Crear vidrio
          </Boton>
        </div>
      </form>
    </DialogoBase>
  );
}
