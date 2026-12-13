"use client";

import { useCallback, useEffect, useState } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";

export interface EstadoCotizacion {
  cargando: boolean;
  cotizacion: Cotizacion | null;
  noEncontrada: boolean;
  error: ErrorAplicacion | null;
  recargar: () => Promise<void>;
  actualizarLocal: (nueva: Cotizacion) => void;
}

export function useCotizacion(casosUso: CasosUsoCotizaciones, id: string): EstadoCotizacion {
  const [cargando, setCargando] = useState(true);
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [error, setError] = useState<ErrorAplicacion | null>(null);

  const aplicarResultado = useCallback(
    (res: Awaited<ReturnType<CasosUsoCotizaciones["obtenerCotizacion"]>>) => {
      if (res.ok) {
        setCotizacion(res.valor);
      } else if (res.error.codigo === "NO_AUTENTICADO") {
        const returnTo = encodeURIComponent(`/cotizaciones/${id}`);
        const destino = new URL(`/api/auth/login?returnTo=${returnTo}`, window.location.origin).toString();
        window.location.assign(destino);
      } else if (res.error.codigo === "COTIZACION_NO_ENCONTRADA") {
        setNoEncontrada(true);
      } else {
        setError(res.error);
      }
      setCargando(false);
    },
    [id],
  );

  useEffect(() => {
    let activo = true;
    void casosUso.obtenerCotizacion(id).then((res) => {
      if (activo) {
        aplicarResultado(res);
      }
    });
    return () => {
      activo = false;
    };
  }, [casosUso, id, aplicarResultado]);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    setNoEncontrada(false);
    const res = await casosUso.obtenerCotizacion(id);
    aplicarResultado(res);
  }, [casosUso, id, aplicarResultado]);

  return {
    cargando,
    cotizacion,
    noEncontrada,
    error,
    recargar,
    actualizarLocal: setCotizacion,
  };
}
