"use client";

import { Mic } from "lucide-react";
import { Boton } from "@/shared/ui";

export interface AvisoDictadoProps {
  onConfirmar: () => void;
  onCancelar: () => void;
}

export function AvisoDictado({ onConfirmar, onCancelar }: Readonly<AvisoDictadoProps>) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-aviso-dictado"
      className="fixed inset-0 z-50 flex items-center justify-center bg-marca-marino/50 p-4"
    >
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-borde bg-superficie p-5 shadow-xl">
        <div className="flex items-center gap-2">
          <Mic className="h-5 w-5 text-marca-azul" aria-hidden="true" />
          <h2 id="titulo-aviso-dictado" className="text-base font-bold text-marca-marino">
            Aviso sobre el dictado por voz
          </h2>
        </div>
        <p className="text-sm text-texto-secundario">
          El dictado lo hace tu navegador. En Chrome y Edge el audio se procesa en los servidores
          de Google o Microsoft; en Safari, en los de Apple. Corte Limpio no recibe audio, solo el
          texto que envíes.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Boton variante="secundario" onClick={onCancelar}>
            Cancelar
          </Boton>
          <Boton onClick={onConfirmar}>Entendido</Boton>
        </div>
      </div>
    </div>
  );
}
