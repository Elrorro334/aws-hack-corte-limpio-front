"use client";

import { useCallback, useState } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";

export interface EstadoCambiarArchivo {
  procesandoId: string | null;
  error: ErrorAplicacion | null;
  cambiarArchivo: (id: string, archivada: boolean) => Promise<Cotizacion | null>;
  limpiarError: () => void;
}

export function useCambiarArchivo(casosUso: CasosUsoCotizaciones): EstadoCambiarArchivo {
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  const [error, setError] = useState<ErrorAplicacion | null>(null);

  const cambiarArchivo = useCallback(
    async (id: string, archivada: boolean): Promise<Cotizacion | null> => {
      setProcesandoId(id);
      setError(null);

      const res = await casosUso.cambiarArchivo(id, archivada);
      setProcesandoId(null);

      if (!res.ok) {
        if (res.error.codigo === "NO_AUTENTICADO") {
          window.location.assign(new URL("/sesion-cerrada", window.location.origin).toString());
          return null;
        }
        setError(res.error);
        return null;
      }

      return res.valor;
    },
    [casosUso],
  );

  const limpiarError = useCallback(() => {
    setError(null);
  }, []);

  return {
    procesandoId,
    error,
    cambiarArchivo,
    limpiarError,
  };
}
