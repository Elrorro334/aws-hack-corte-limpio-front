"use client";

import { RefreshCw } from "lucide-react";
import { Boton } from "@/shared/ui";

export interface AvisoDesactualizadoProps {
  actualizando: boolean;
  onActualizar: () => void;
}

export function AvisoDesactualizado({
  actualizando,
  onActualizar,
}: Readonly<AvisoDesactualizadoProps>) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-alerta/40 bg-alerta-suave px-4 py-3 text-sm"
    >
      <p className="font-medium text-marca-marino">
        Editaste la cotización después de compartirla. El cliente ve la versión anterior.
      </p>
      <Boton variante="secundario" disabled={actualizando} onClick={onActualizar}>
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        <span>{actualizando ? "Actualizando..." : "Actualizar enlace"}</span>
      </Boton>
    </div>
  );
}
