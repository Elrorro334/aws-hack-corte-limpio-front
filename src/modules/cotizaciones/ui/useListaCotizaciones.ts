"use client";

import { useCallback, useState } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { PaginaCotizaciones, ResumenCotizacion } from "../domain/modelos";

export interface EstadoListaCotizaciones {
  tarjetas: ResumenCotizacion[];
  siguienteCursor?: string;
  cargandoMas: boolean;
  error: ErrorAplicacion | null;
  anuncio: string;
  cargarMas: () => Promise<void>;
  reintentar: () => Promise<void>;
  quitarTarjeta: (id: string) => void;
  restaurarTarjetaEnLista: (resumen: ResumenCotizacion, indice: number) => void;
}

export function useListaCotizaciones(
  paginaInicial: PaginaCotizaciones,
  archivadas: boolean,
  casosUso: CasosUsoCotizaciones,
): EstadoListaCotizaciones {
  const [tarjetas, setTarjetas] = useState<ResumenCotizacion[]>(() => paginaInicial.cotizaciones);
  const [siguienteCursor, setSiguienteCursor] = useState<string | undefined>(
    () => paginaInicial.siguienteCursor,
  );
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState<ErrorAplicacion | null>(null);
  const [anuncio, setAnuncio] = useState("");
  const [vistaAnterior, setVistaAnterior] = useState(archivadas);
  const [paginaAnterior, setPaginaAnterior] = useState(paginaInicial);

  if (vistaAnterior !== archivadas || paginaAnterior !== paginaInicial) {
    setVistaAnterior(archivadas);
    setPaginaAnterior(paginaInicial);
    setTarjetas(paginaInicial.cotizaciones);
    setSiguienteCursor(paginaInicial.siguienteCursor);
    setError(null);
    setAnuncio("");
  }

  const cargarMas = useCallback(async () => {
    if (!siguienteCursor || cargandoMas) {
      return;
    }

    setCargandoMas(true);
    setError(null);

    const res = await casosUso.listarCotizaciones({ archivadas, cursor: siguienteCursor });
    setCargandoMas(false);

    if (!res.ok) {
      if (res.error.codigo === "NO_AUTENTICADO") {
        window.location.assign(new URL("/sesion-cerrada", window.location.origin).toString());
        return;
      }
      setError(res.error);
      return;
    }

    const existentes = new Set(tarjetas.map((t) => t.id));
    const nuevas = res.valor.cotizaciones.filter((t) => !existentes.has(t.id));
    setTarjetas((previas) => {
      const idsPrevios = new Set(previas.map((t) => t.id));
      const sinDuplicar = res.valor.cotizaciones.filter((t) => !idsPrevios.has(t.id));
      return [...previas, ...sinDuplicar];
    });
    setSiguienteCursor(res.valor.siguienteCursor);
    if (nuevas.length > 0) {
      setAnuncio(`Se cargaron ${nuevas.length} cotizaciones más.`);
    }
  }, [archivadas, cargandoMas, casosUso, siguienteCursor, tarjetas]);

  const quitarTarjeta = useCallback((id: string) => {
    setTarjetas((previas) => previas.filter((t) => t.id !== id));
  }, []);

  const restaurarTarjetaEnLista = useCallback((resumen: ResumenCotizacion, indice: number) => {
    setTarjetas((previas) => {
      if (previas.some((t) => t.id === resumen.id)) {
        return previas;
      }
      const copia = [...previas];
      const pos = Math.min(Math.max(indice, 0), copia.length);
      copia.splice(pos, 0, resumen);
      return copia;
    });
  }, []);

  return {
    tarjetas,
    siguienteCursor,
    cargandoMas,
    error,
    anuncio,
    cargarMas,
    reintentar: cargarMas,
    quitarTarjeta,
    restaurarTarjetaEnLista,
  };
}
