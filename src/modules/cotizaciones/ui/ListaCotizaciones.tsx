"use client";

import { Archive, RotateCcw } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Boton } from "@/shared/ui";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import { rangoAtajo } from "../domain/filtros";
import type {
  FiltrosCotizaciones,
  ResumenCotizacion,
  ResumenCotizacionesUsuario,
} from "../domain/modelos";
import { AvisoDeshacer } from "./AvisoDeshacer";
import { AvisoError } from "./AvisoError";
import { BarraFiltros } from "./BarraFiltros";
import { ChipsFiltros } from "./ChipsFiltros";
import { EstadoSinResultados } from "./EstadoSinResultados";
import { EstadoVacio } from "./EstadoVacio";
import { ResumenCotizaciones } from "./ResumenCotizaciones";
import { TarjetaCotizacion } from "./TarjetaCotizacion";
import {
  useBusquedaCotizaciones,
  type PaginaInicialBusqueda,
} from "./useBusquedaCotizaciones";
import { useCambiarArchivo } from "./useCambiarArchivo";
import { useResumen } from "./useResumen";
import { VistasCotizacion } from "./VistasCotizacion";

export interface ListaCotizacionesProps {
  paginaInicial: PaginaInicialBusqueda;
  archivadas: boolean;
  casosUso: CasosUsoCotizaciones;
  resumenInicial?: ResumenCotizacionesUsuario;
  filtrosIniciales?: FiltrosCotizaciones;
}

interface RegistroArchivado {
  resumen: ResumenCotizacion;
  indice: number;
}

interface AccionPendiente {
  resumen: ResumenCotizacion;
  indice: number;
  archivada: boolean;
}

export function ListaCotizaciones({
  paginaInicial,
  archivadas,
  casosUso,
  resumenInicial,
  filtrosIniciales,
}: Readonly<ListaCotizacionesProps>) {
  const {
    tarjetas,
    siguienteCursor,
    revisionCompleta,
    cargandoMas,
    error: errorLista,
    anuncio: anuncioLista,
    textoBusqueda,
    filtros,
    hayFiltros,
    actualizarTextoBusqueda,
    enviarBusquedaInmediata,
    aplicarEstado,
    aplicarFechas,
    limpiarFiltros,
    cargarMas,
    seguirBuscando,
    reintentar: reintentarLista,
    quitarTarjeta,
    restaurarTarjetaEnLista,
  } = useBusquedaCotizaciones(
    paginaInicial,
    {
      ...filtrosIniciales,
      archivadas,
    },
    casosUso,
  );

  const { resumen, refrescarResumen } = useResumen(casosUso, resumenInicial);

  const {
    procesandoId,
    error: errorArchivo,
    cambiarArchivo,
    limpiarError: limpiarErrorArchivo,
  } = useCambiarArchivo(casosUso);

  const [archivadaReciente, setArchivadaReciente] = useState<RegistroArchivado | null>(null);
  const [anuncioAccion, setAnuncioAccion] = useState("");
  const [ultimaAccionFallida, setUltimaAccionFallida] = useState<AccionPendiente | null>(null);
  const [vistaAnterior, setVistaAnterior] = useState(archivadas);

  if (vistaAnterior !== archivadas) {
    setVistaAnterior(archivadas);
    setArchivadaReciente(null);
    setAnuncioAccion("");
    setUltimaAccionFallida(null);
    limpiarErrorArchivo();
  }

  const enlacesRef = useRef(new Map<string, HTMLAnchorElement>());
  const encabezadoRef = useRef<HTMLHeadingElement>(null);

  const enfocarTrasQuitar = useCallback(
    (indice: number) => {
      const siguienteId = tarjetas[indice + 1]?.id ?? tarjetas[indice - 1]?.id ?? null;
      if (siguienteId) {
        enlacesRef.current.get(siguienteId)?.focus();
      } else {
        encabezadoRef.current?.focus();
      }
    },
    [tarjetas],
  );

  const ejecutarCambioArchivo = useCallback(
    async (resumenItem: ResumenCotizacion, indice: number, archivar: boolean) => {
      const resultado = await cambiarArchivo(resumenItem.id, archivar);
      if (!resultado) {
        setUltimaAccionFallida({ resumen: resumenItem, indice, archivada: archivar });
        return;
      }

      setUltimaAccionFallida(null);
      quitarTarjeta(resumenItem.id);
      enfocarTrasQuitar(indice);
      void refrescarResumen();

      if (archivar) {
        setArchivadaReciente({ resumen: resumenItem, indice });
        setAnuncioAccion("");
      } else {
        setAnuncioAccion("Cotización restaurada.");
      }
    },
    [cambiarArchivo, enfocarTrasQuitar, quitarTarjeta, refrescarResumen],
  );

  const manejarDeshacer = useCallback(
    async (registro: RegistroArchivado) => {
      const { resumen: resumenItem, indice } = registro;
      const resultado = await cambiarArchivo(resumenItem.id, false);
      if (!resultado) {
        setUltimaAccionFallida({ resumen: resumenItem, indice, archivada: false });
        return;
      }
      setUltimaAccionFallida(null);
      setArchivadaReciente(null);
      restaurarTarjetaEnLista(resumenItem, indice);
      setAnuncioAccion("Cotización restaurada.");
      void refrescarResumen();
    },
    [cambiarArchivo, refrescarResumen, restaurarTarjetaEnLista],
  );

  const cerrarAvisoDeshacer = useCallback(() => {
    setArchivadaReciente(null);
  }, []);

  const reintentarAccion = useCallback(
    (accion: AccionPendiente) => {
      if (!accion.archivada && archivadaReciente?.resumen.id === accion.resumen.id) {
        void manejarDeshacer(archivadaReciente);
        return;
      }
      void ejecutarCambioArchivo(accion.resumen, accion.indice, accion.archivada);
    },
    [archivadaReciente, ejecutarCambioArchivo, manejarDeshacer],
  );

  const anuncioCombinado = anuncioAccion || anuncioLista;
  const mostrarSeguirBuscando = Boolean(!revisionCompleta && siguienteCursor);
  const mostrarCargarMas = Boolean(revisionCompleta && siguienteCursor);

  let estadoSinTarjetas = <EstadoVacio archivadas={archivadas} />;
  if (hayFiltros) {
    estadoSinTarjetas = (
      <EstadoSinResultados
        onLimpiarFiltros={() => {
          void limpiarFiltros();
        }}
      />
    );
  }

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            ref={encabezadoRef}
            tabIndex={-1}
            className="text-2xl font-bold tracking-tight text-marca-marino focus:outline-none sm:text-3xl"
          >
            Mis cotizaciones
          </h1>
          <p className="mt-1 text-sm text-texto-secundario">
            Consulta, retoma y organiza tus cotizaciones recientes.
          </p>
        </div>
        <VistasCotizacion archivadas={archivadas} />
      </div>

      {resumen ? (
        <ResumenCotizaciones
          resumen={resumen}
          onSeleccionarActivas={() => {
            void limpiarFiltros();
          }}
          onSeleccionarPorCompletar={() => {
            void aplicarEstado("por_completar");
          }}
          onSeleccionarMes={() => {
            void aplicarFechas(rangoAtajo("este_mes"));
          }}
        />
      ) : null}

      <BarraFiltros
        textoBusqueda={textoBusqueda}
        estado={filtros.estado ?? "todas"}
        desde={filtros.desde}
        hasta={filtros.hasta}
        onCambiarTexto={actualizarTextoBusqueda}
        onEnviarTexto={(valor) => {
          void enviarBusquedaInmediata(valor);
        }}
        onCambiarEstado={(estado) => {
          void aplicarEstado(estado);
        }}
        onCambiarFechas={(rango) => {
          void aplicarFechas(rango);
        }}
      />

      <ChipsFiltros
        filtros={filtros}
        onQuitarBusqueda={() => {
          void enviarBusquedaInmediata("");
          actualizarTextoBusqueda("");
        }}
        onQuitarEstado={() => {
          void aplicarEstado("todas");
        }}
        onQuitarFechas={() => {
          void aplicarFechas({});
        }}
        onLimpiarTodo={() => {
          void limpiarFiltros();
        }}
      />

      <div aria-live="polite" className="sr-only">
        {anuncioCombinado}
      </div>

      {archivadaReciente ? (
        <AvisoDeshacer
          key={archivadaReciente.resumen.id}
          mensaje="Cotización archivada"
          procesando={procesandoId === archivadaReciente.resumen.id}
          onDeshacer={() => {
            void manejarDeshacer(archivadaReciente);
          }}
          onCerrar={cerrarAvisoDeshacer}
        />
      ) : null}

      {errorArchivo ? (
        <AvisoError
          error={errorArchivo}
          onReintentar={
            ultimaAccionFallida
              ? () => {
                  reintentarAccion(ultimaAccionFallida);
                }
              : undefined
          }
        />
      ) : null}

      {tarjetas.length === 0 ? (
        estadoSinTarjetas
      ) : (
        <ul className="space-y-3">
          {tarjetas.map((item, indice) => {
            const nombreCliente = item.cliente ?? "Sin cliente";
            const cargandoTarjeta = procesandoId === item.id;
            const accion = archivadas ? (
              <Boton
                variante="secundario"
                cargando={cargandoTarjeta}
                disabled={procesandoId !== null}
                aria-label={`Restaurar cotización de ${nombreCliente}`}
                onClick={() => {
                  void ejecutarCambioArchivo(item, indice, false);
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restaurar</span>
              </Boton>
            ) : (
              <Boton
                variante="fantasma"
                cargando={cargandoTarjeta}
                disabled={procesandoId !== null}
                aria-label={`Archivar cotización de ${nombreCliente}`}
                onClick={() => {
                  void ejecutarCambioArchivo(item, indice, true);
                }}
              >
                <Archive className="h-4 w-4" aria-hidden="true" />
                <span>Archivar</span>
              </Boton>
            );

            return (
              <li key={item.id}>
                <TarjetaCotizacion
                  resumen={item}
                  accion={accion}
                  enlaceRef={(elemento) => {
                    if (elemento) {
                      enlacesRef.current.set(item.id, elemento);
                    } else {
                      enlacesRef.current.delete(item.id);
                    }
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}

      {errorLista ? <AvisoError error={errorLista} onReintentar={reintentarLista} /> : null}

      {mostrarSeguirBuscando ? (
        <div className="flex justify-center pt-2">
          <Boton variante="secundario" cargando={cargandoMas} onClick={seguirBuscando}>
            Seguir buscando
          </Boton>
        </div>
      ) : null}

      {mostrarCargarMas ? (
        <div className="flex justify-center pt-2">
          <Boton variante="secundario" cargando={cargandoMas} onClick={cargarMas}>
            Cargar más
          </Boton>
        </div>
      ) : null}
    </main>
  );
}
