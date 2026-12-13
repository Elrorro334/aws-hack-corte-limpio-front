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

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    setNoEncontrada(false);

    const res = await casosUso.obtenerCotizacion(id);
    if (res.ok) {
      setCotizacion(res.valor);
    } else if (res.error.codigo === "NO_AUTENTICADO") {
      window.location.assign(`/api/auth/login?returnTo=${encodeURIComponent(`/cotizaciones/${id}`)}`);
    } else if (res.error.codigo === "COTIZACION_NO_ENCONTRADA") {
      setNoEncontrada(true);
    } else {
      setError(res.error);
    }
    setCargando(false);
  }, [casosUso, id]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return {
    cargando,
    cotizacion,
    noEncontrada,
    error,
    recargar: cargar,
    actualizarLocal: setCotizacion,
  };
}
