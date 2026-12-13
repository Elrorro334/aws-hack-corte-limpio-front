"use client";

import { useEffect, useRef, useState } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";

export interface EstadoGenerarBorrador {
  cargando: boolean;
  error: ErrorAplicacion | null;
  esperaSegundos: number;
  enviar: (descripcion: string, cliente?: string, esReintento?: boolean) => Promise<Cotizacion | null>;
  limpiarError: () => void;
}

function crearClaveIdempotencia(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function useGenerarBorrador(casosUso: CasosUsoCotizaciones): EstadoGenerarBorrador {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<ErrorAplicacion | null>(null);
  const [esperaSegundos, setEsperaSegundos] = useState(0);
  const claveActual = useRef<string | null>(null);

  useEffect(() => {
    if (esperaSegundos <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setEsperaSegundos((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [esperaSegundos]);

  async function enviar(
    descripcion: string,
    cliente?: string,
    esReintento = false,
  ): Promise<Cotizacion | null> {
    if (!esReintento || !claveActual.current) {
      claveActual.current = crearClaveIdempotencia();
    }

    setCargando(true);
    setError(null);

    try {
      const resultado = await casosUso.generarBorrador({
        descripcion,
        cliente,
        idempotencyKey: claveActual.current,
      });

      if (resultado.ok) {
        claveActual.current = null;
        return resultado.valor;
      }

      if (resultado.error.codigo === "NO_AUTENTICADO") {
        const destino = new URL("/api/auth/login?returnTo=/cotizar", window.location.origin).toString();
        window.location.assign(destino);
        return null;
      }

      if (resultado.error.codigo === "LIMITE_EXCEDIDO") {
        setEsperaSegundos(resultado.error.reintentarEnSegundos ?? 10);
      }

      setError(resultado.error);
      return null;
    } finally {
      setCargando(false);
    }
  }

  return {
    cargando,
    error,
    esperaSegundos,
    enviar,
    limpiarError: () => setError(null),
  };
}
