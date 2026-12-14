"use client";

import { useEffect, useRef, useState } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";

export interface EstadoGenerarBorrador {
  cargando: boolean;
  error: ErrorAplicacion | null;
  esperaSegundos: number;
  enviar: (
    descripcion: string,
    cliente?: string,
    esReintento?: boolean,
    imagenes?: readonly string[],
  ) => Promise<Cotizacion | null>;
  invalidarClave: () => void;
  limpiarError: () => void;
}

const MENSAJE_CONFLICTO_IDEMPOTENCIA =
  "Esta solicitud ya se está procesando o cambió; intenta de nuevo";

const ERRORES_REINTENTABLES_MISMA_CLAVE = new Set([
  "COPILOTO_NO_DISPONIBLE",
  "TIEMPO_AGOTADO",
  "RED_NO_DISPONIBLE",
]);

function ajustarOctetoUuid(octeto: number, indice: number): number {
  if (indice === 6) return (octeto & 0x0f) | 0x40;
  if (indice === 8) return (octeto & 0x3f) | 0x80;
  return octeto;
}

function crearClaveIdempotencia(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b, i) => ajustarOctetoUuid(b, i).toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function useGenerarBorrador(casosUso: CasosUsoCotizaciones): EstadoGenerarBorrador {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<ErrorAplicacion | null>(null);
  const [esperaSegundos, setEsperaSegundos] = useState(0);
  const claveActual = useRef<string | null>(null);
  const firmaClave = useRef<string | null>(null);

  function invalidarClave() {
    claveActual.current = null;
    firmaClave.current = null;
  }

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
    imagenes?: readonly string[],
  ): Promise<Cotizacion | null> {
    const firma = JSON.stringify([descripcion.trim(), cliente?.trim() ?? "", imagenes ?? []]);
    const puedeReusar = Boolean(
      claveActual.current &&
        firmaClave.current === firma &&
        (esReintento || error === null || ERRORES_REINTENTABLES_MISMA_CLAVE.has(error.codigo)),
    );

    if (!puedeReusar) {
      claveActual.current = crearClaveIdempotencia();
      firmaClave.current = firma;
    }

    setCargando(true);
    setError(null);

    try {
      const resultado = await casosUso.generarBorrador({
        descripcion,
        cliente,
        ...(imagenes && imagenes.length > 0 ? { imagenes } : {}),
        idempotencyKey: claveActual.current!,
      });

      if (resultado.ok) {
        invalidarClave();
        return resultado.valor;
      }

      if (resultado.error.codigo === "NO_AUTENTICADO") {
        invalidarClave();
        const destino = new URL("/api/auth/login?returnTo=/cotizar", window.location.origin).toString();
        window.location.assign(destino);
        return null;
      }

      if (resultado.error.codigo === "IDEMPOTENCIA_EN_CONFLICTO") {
        invalidarClave();
        setError({
          ...resultado.error,
          mensaje: MENSAJE_CONFLICTO_IDEMPOTENCIA,
        });
        return null;
      }

      if (!ERRORES_REINTENTABLES_MISMA_CLAVE.has(resultado.error.codigo)) {
        invalidarClave();
      }

      if (resultado.error.codigo === "LIMITE_EXCEDIDO") {
        setEsperaSegundos(resultado.error.reintentarEnSegundos ?? 5);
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
    invalidarClave,
    limpiarError: () => setError(null),
  };
}
