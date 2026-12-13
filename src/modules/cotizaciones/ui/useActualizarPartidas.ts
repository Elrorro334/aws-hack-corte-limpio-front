"use client";

import { useEffect, useState } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion, PartidaEntrada } from "../domain/modelos";

export interface EstadoActualizarPartidas {
  guardando: boolean;
  error: ErrorAplicacion | null;
  esperaSegundos: number;
  guardar: (id: string, partidas: PartidaEntrada[]) => Promise<Cotizacion | null>;
  limpiarError: () => void;
}

export function useActualizarPartidas(casosUso: CasosUsoCotizaciones): EstadoActualizarPartidas {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<ErrorAplicacion | null>(null);
  const [esperaSegundos, setEsperaSegundos] = useState(0);

  useEffect(() => {
    if (esperaSegundos <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setEsperaSegundos((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [esperaSegundos]);

  async function guardar(id: string, partidas: PartidaEntrada[]): Promise<Cotizacion | null> {
    setGuardando(true);
    setError(null);

    try {
      const res = await casosUso.actualizarPartidas(id, partidas);
      if (res.ok) {
        return res.valor;
      }

      if (res.error.codigo === "NO_AUTENTICADO") {
        const returnTo = encodeURIComponent(`/cotizaciones/${id}`);
        const destino = new URL(`/api/auth/login?returnTo=${returnTo}`, window.location.origin).toString();
        window.location.assign(destino);
        return null;
      }

      if (res.error.codigo === "LIMITE_EXCEDIDO") {
        setEsperaSegundos(res.error.reintentarEnSegundos ?? 5);
      }

      setError(res.error);
      return null;
    } finally {
      setGuardando(false);
    }
  }

  return {
    guardando,
    error,
    esperaSegundos,
    guardar,
    limpiarError: () => setError(null),
  };
}
