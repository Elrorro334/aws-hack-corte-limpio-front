"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import { MIN_LONGITUD_Q, tieneFiltrosActivos } from "../domain/filtros";
import type {
  EstadoFiltroCotizacion,
  FiltrosCotizaciones,
  PaginaCotizaciones,
  ResumenCotizacion,
} from "../domain/modelos";

export const DEBOUNCE_BUSQUEDA_MS = 400;

export interface PaginaInicialBusqueda extends PaginaCotizaciones {
  revisionCompleta?: boolean;
}

export interface EstadoBusquedaCotizaciones {
  tarjetas: ResumenCotizacion[];
  siguienteCursor?: string;
  revisionCompleta: boolean;
  cargando: boolean;
  cargandoMas: boolean;
  error: ErrorAplicacion | null;
  anuncio: string;
  textoBusqueda: string;
  filtros: FiltrosCotizaciones;
  hayFiltros: boolean;
  actualizarTextoBusqueda: (valor: string) => void;
  enviarBusquedaInmediata: (valor: string) => Promise<void>;
  aplicarEstado: (estado: EstadoFiltroCotizacion) => Promise<void>;
  aplicarFechas: (rango: { desde?: string; hasta?: string }) => Promise<void>;
  limpiarFiltros: () => Promise<void>;
  cargarMas: () => Promise<void>;
  seguirBuscando: () => Promise<void>;
  reintentar: () => Promise<void>;
  quitarTarjeta: (id: string) => void;
  restaurarTarjetaEnLista: (resumen: ResumenCotizacion, indice: number) => void;
}

function sincronizarFiltrosEnUrl(filtros: FiltrosCotizaciones) {
  if (typeof window === "undefined") {
    return;
  }
  const params = new URLSearchParams();
  if (filtros.archivadas) {
    params.set("vista", "archivadas");
  }
  if (filtros.estado && filtros.estado !== "todas") {
    params.set("estado", filtros.estado);
  }
  if (filtros.desde) {
    params.set("desde", filtros.desde);
  }
  if (filtros.hasta) {
    params.set("hasta", filtros.hasta);
  }
  const query = params.toString();
  const destino = query.length > 0 ? `/cotizaciones?${query}` : "/cotizaciones";
  window.history.replaceState(null, "", destino);
}

export function useBusquedaCotizaciones(
  paginaInicial: PaginaInicialBusqueda,
  filtrosIniciales: FiltrosCotizaciones,
  casosUso: CasosUsoCotizaciones,
): EstadoBusquedaCotizaciones {
  const [tarjetas, setTarjetas] = useState<ResumenCotizacion[]>(() => paginaInicial.cotizaciones);
  const [siguienteCursor, setSiguienteCursor] = useState<string | undefined>(
    () => paginaInicial.siguienteCursor,
  );
  const [revisionCompleta, setRevisionCompleta] = useState<boolean>(
    () => paginaInicial.revisionCompleta ?? true,
  );
  const [filtros, setFiltros] = useState<FiltrosCotizaciones>(() => ({
    archivadas: filtrosIniciales.archivadas ?? false,
    estado: filtrosIniciales.estado ?? "todas",
    ...(filtrosIniciales.desde ? { desde: filtrosIniciales.desde } : {}),
    ...(filtrosIniciales.hasta ? { hasta: filtrosIniciales.hasta } : {}),
  }));
  const [textoBusqueda, setTextoBusqueda] = useState("");
  const [cargando, setCargando] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState<ErrorAplicacion | null>(null);
  const [anuncio, setAnuncio] = useState("");

  const claveInicial = JSON.stringify({
    a: filtrosIniciales.archivadas ?? false,
    e: filtrosIniciales.estado ?? "todas",
    d: filtrosIniciales.desde ?? "",
    h: filtrosIniciales.hasta ?? "",
    c: paginaInicial.siguienteCursor ?? "",
    ids: paginaInicial.cotizaciones.map((item) => item.id),
  });
  const [claveAnterior, setClaveAnterior] = useState(claveInicial);

  const solicitudActualRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const temporizadorDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimaPeticionRef = useRef<{ filtros: FiltrosCotizaciones; cursor?: string; acumular: boolean } | null>(null);

  if (claveAnterior !== claveInicial) {
    setClaveAnterior(claveInicial);
    setTarjetas(paginaInicial.cotizaciones);
    setSiguienteCursor(paginaInicial.siguienteCursor);
    setRevisionCompleta(paginaInicial.revisionCompleta ?? true);
    setFiltros({
      archivadas: filtrosIniciales.archivadas ?? false,
      estado: filtrosIniciales.estado ?? "todas",
      ...(filtrosIniciales.desde ? { desde: filtrosIniciales.desde } : {}),
      ...(filtrosIniciales.hasta ? { hasta: filtrosIniciales.hasta } : {}),
    });
    setTextoBusqueda("");
    setError(null);
    setAnuncio("");
  }

  const cancelarPendientes = useCallback(() => {
    if (temporizadorDebounceRef.current !== null) {
      clearTimeout(temporizadorDebounceRef.current);
      temporizadorDebounceRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => cancelarPendientes, [cancelarPendientes]);

  const ejecutarConsulta = useCallback(
    async (
      nuevosFiltros: FiltrosCotizaciones,
      opciones: { cursor?: string; acumular: boolean },
    ) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controlador = new AbortController();
      abortControllerRef.current = controlador;
      const idSolicitud = ++solicitudActualRef.current;
      ultimaPeticionRef.current = {
        filtros: nuevosFiltros,
        cursor: opciones.cursor,
        acumular: opciones.acumular,
      };

      if (opciones.acumular) {
        setCargandoMas(true);
      } else {
        setCargando(true);
      }
      setError(null);

      const usarBusqueda = tieneFiltrosActivos(nuevosFiltros);
      const res = usarBusqueda
        ? await casosUso.buscarCotizaciones({
            ...nuevosFiltros,
            cursor: opciones.cursor,
            signal: controlador.signal,
          })
        : await casosUso.listarCotizaciones({
            archivadas: nuevosFiltros.archivadas ?? false,
            cursor: opciones.cursor,
          });

      if (idSolicitud !== solicitudActualRef.current) {
        return;
      }

      if (opciones.acumular) {
        setCargandoMas(false);
      } else {
        setCargando(false);
      }

      if (!res.ok) {
        if (res.error.codigo === "SOLICITUD_CANCELADA") {
          return;
        }
        if (res.error.codigo === "NO_AUTENTICADO") {
          window.location.assign(new URL("/sesion-cerrada", window.location.origin).toString());
          return;
        }
        setError(res.error);
        return;
      }

      const entrantes = res.valor.cotizaciones;
      const revision =
        "revisionCompleta" in res.valor ? Boolean(res.valor.revisionCompleta) : true;

      if (opciones.acumular) {
        const existentes = new Set(tarjetas.map((t) => t.id));
        const agregadas = entrantes.filter((t) => !existentes.has(t.id)).length;
        setTarjetas((previas) => {
          const ids = new Set(previas.map((t) => t.id));
          return [...previas, ...entrantes.filter((t) => !ids.has(t.id))];
        });
        if (agregadas > 0) {
          setAnuncio(`Se cargaron ${agregadas} cotizaciones más.`);
        }
      } else {
        setTarjetas(entrantes);
        setAnuncio(
          entrantes.length === 0
            ? "No se encontraron cotizaciones."
            : `Se encontraron ${entrantes.length} cotizaciones.`,
        );
      }
      setSiguienteCursor(res.valor.siguienteCursor);
      setRevisionCompleta(revision);
    },
    [casosUso, tarjetas],
  );

  const aplicarFiltros = useCallback(
    async (siguiente: FiltrosCotizaciones, actualizarUrl: boolean) => {
      setFiltros(siguiente);
      if (actualizarUrl) {
        sincronizarFiltrosEnUrl(siguiente);
      }
      await ejecutarConsulta(siguiente, { acumular: false });
    },
    [ejecutarConsulta],
  );

  const actualizarTextoBusqueda = useCallback(
    (valor: string) => {
      setTextoBusqueda(valor);
      if (temporizadorDebounceRef.current !== null) {
        clearTimeout(temporizadorDebounceRef.current);
        temporizadorDebounceRef.current = null;
      }
      const limpio = valor.trim();
      if (limpio.length === 1) {
        return;
      }
      const siguiente: FiltrosCotizaciones = {
        ...filtros,
        q: limpio.length >= MIN_LONGITUD_Q ? limpio : undefined,
      };
      temporizadorDebounceRef.current = setTimeout(() => {
        temporizadorDebounceRef.current = null;
        void aplicarFiltros(siguiente, false);
      }, DEBOUNCE_BUSQUEDA_MS);
    },
    [aplicarFiltros, filtros],
  );

  const enviarBusquedaInmediata = useCallback(
    async (valor: string) => {
      if (temporizadorDebounceRef.current !== null) {
        clearTimeout(temporizadorDebounceRef.current);
        temporizadorDebounceRef.current = null;
      }
      const limpio = valor.trim();
      if (limpio.length === 1) {
        return;
      }
      const siguiente: FiltrosCotizaciones = {
        ...filtros,
        q: limpio.length >= MIN_LONGITUD_Q ? limpio : undefined,
      };
      await aplicarFiltros(siguiente, false);
    },
    [aplicarFiltros, filtros],
  );

  const aplicarEstado = useCallback(
    async (estado: EstadoFiltroCotizacion) => {
      const siguiente: FiltrosCotizaciones = { ...filtros, estado };
      await aplicarFiltros(siguiente, true);
    },
    [aplicarFiltros, filtros],
  );

  const aplicarFechas = useCallback(
    async (rango: { desde?: string; hasta?: string }) => {
      const siguiente: FiltrosCotizaciones = {
        ...filtros,
        desde: rango.desde,
        hasta: rango.hasta,
      };
      await aplicarFiltros(siguiente, true);
    },
    [aplicarFiltros, filtros],
  );

  const limpiarFiltros = useCallback(async () => {
    cancelarPendientes();
    setTextoBusqueda("");
    const base: FiltrosCotizaciones = {
      archivadas: filtros.archivadas ?? false,
      estado: "todas",
    };
    await aplicarFiltros(base, true);
  }, [aplicarFiltros, cancelarPendientes, filtros.archivadas]);

  const cargarSiguiente = useCallback(async () => {
    if (!siguienteCursor || cargandoMas || cargando) {
      return;
    }
    await ejecutarConsulta(filtros, { cursor: siguienteCursor, acumular: true });
  }, [cargando, cargandoMas, ejecutarConsulta, filtros, siguienteCursor]);

  const reintentar = useCallback(async () => {
    if (ultimaPeticionRef.current) {
      await ejecutarConsulta(ultimaPeticionRef.current.filtros, {
        cursor: ultimaPeticionRef.current.cursor,
        acumular: ultimaPeticionRef.current.acumular,
      });
      return;
    }
    await cargarSiguiente();
  }, [cargarSiguiente, ejecutarConsulta]);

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
    revisionCompleta,
    cargando,
    cargandoMas,
    error,
    anuncio,
    textoBusqueda,
    filtros,
    hayFiltros: tieneFiltrosActivos(filtros),
    actualizarTextoBusqueda,
    enviarBusquedaInmediata,
    aplicarEstado,
    aplicarFechas,
    limpiarFiltros,
    cargarMas: cargarSiguiente,
    seguirBuscando: cargarSiguiente,
    reintentar,
    quitarTarjeta,
    restaurarTarjetaEnLista,
  };
}
