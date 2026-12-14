"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Boton } from "@/shared/ui";

export const DURACION_AVISO_DESHACER_MS = 8000;

export interface AvisoDeshacerProps {
  mensaje: string;
  procesando: boolean;
  onDeshacer: () => void;
  onCerrar: () => void;
}

export function AvisoDeshacer({
  mensaje,
  procesando,
  onDeshacer,
  onCerrar,
}: Readonly<AvisoDeshacerProps>) {
  useEffect(() => {
    const temporizador = setTimeout(() => {
      onCerrar();
    }, DURACION_AVISO_DESHACER_MS);
    return () => clearTimeout(temporizador);
  }, [onCerrar]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-marca-azul/30 bg-superficie px-4 py-3 text-sm text-texto shadow-sm transition-opacity duration-200 motion-reduce:transition-none"
    >
      <span className="font-medium text-marca-marino">{mensaje}</span>
      <Boton variante="secundario" cargando={procesando} onClick={onDeshacer}>
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        <span>Deshacer</span>
      </Boton>
    </div>
  );
}
