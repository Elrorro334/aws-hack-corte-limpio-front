"use client";

import { Archive, RotateCcw } from "lucide-react";
import { Boton } from "@/shared/ui";

export interface AvisoArchivadaProps {
  procesando: boolean;
  onRestaurar: () => void;
}

export function AvisoArchivada({ procesando, onRestaurar }: Readonly<AvisoArchivadaProps>) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-marca-azul/30 bg-marca-azul-suave px-4 py-3 text-marca-marino"
    >
      <div className="flex items-start gap-2.5">
        <Archive className="mt-0.5 h-5 w-5 shrink-0 text-marca-azul" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-marca-marino">Cotización archivada</p>
          <p className="text-xs text-texto-secundario">
            Esta cotización es de solo lectura. Restáurala para editar sus partidas.
          </p>
        </div>
      </div>

      <Boton variante="secundario" cargando={procesando} onClick={onRestaurar}>
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        <span>Restaurar</span>
      </Boton>
    </div>
  );
}
