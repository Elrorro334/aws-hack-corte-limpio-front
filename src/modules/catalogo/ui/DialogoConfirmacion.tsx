"use client";

import { Boton } from "@/shared/ui";
import { DialogoBase } from "./DialogoBase";

export interface DialogoConfirmacionProps {
  titulo: string;
  descripcion: string;
  etiquetaConfirmar: string;
  procesando?: boolean;
  error?: string | null;
  onConfirmar: () => void;
  onCerrar: () => void;
}

export function DialogoConfirmacion({
  titulo,
  descripcion,
  etiquetaConfirmar,
  procesando = false,
  error = null,
  onConfirmar,
  onCerrar,
}: Readonly<DialogoConfirmacionProps>) {
  return (
    <DialogoBase titulo={titulo} onCerrar={onCerrar}>
      <div className="space-y-4">
        <p className="text-sm text-texto">{descripcion}</p>
        {error ? (
          <p role="alert" className="text-sm font-medium text-peligro">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Boton variante="secundario" disabled={procesando} onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton variante="primario" cargando={procesando} onClick={onConfirmar}>
            {etiquetaConfirmar}
          </Boton>
        </div>
      </div>
    </DialogoBase>
  );
}
