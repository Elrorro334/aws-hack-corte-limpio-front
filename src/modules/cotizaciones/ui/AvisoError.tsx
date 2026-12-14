"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import type { ErrorAplicacion } from "@/shared/core/result";
import { Boton } from "@/shared/ui";

export interface AvisoErrorProps {
  error: ErrorAplicacion;
  esperaSegundos?: number;
  onReintentar?: () => void;
}

const ERRORES_REINTENTABLES = new Set([
  "COPILOTO_NO_DISPONIBLE",
  "TIEMPO_AGOTADO",
  "RED_NO_DISPONIBLE",
  "ERROR_INTERNO",
]);

export function AvisoError({ error, esperaSegundos = 0, onReintentar }: Readonly<AvisoErrorProps>) {
  const puedeReintentar = Boolean(onReintentar && ERRORES_REINTENTABLES.has(error.codigo));

  return (
    <div
      role="alert"
      className="rounded-xl border border-peligro/30 bg-peligro/10 p-4 text-sm text-texto"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-peligro" aria-hidden="true" />
        <div className="flex-1 space-y-2">
          <p className="font-semibold text-texto">{error.mensaje}</p>
          {esperaSegundos > 0 ? (
            <p className="text-xs font-medium text-texto">
              Podrás volver a intentarlo en {esperaSegundos} segundos.
            </p>
          ) : null}
          {error.solicitudId ? (
            <p className="text-xs text-texto-secundario">Referencia: {error.solicitudId}</p>
          ) : null}
          {puedeReintentar ? (
            <div className="pt-1">
              <Boton variante="secundario" onClick={onReintentar}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Reintentar</span>
              </Boton>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
