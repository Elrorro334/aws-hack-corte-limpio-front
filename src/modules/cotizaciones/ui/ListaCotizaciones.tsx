"use client";

import { Archive, RotateCcw } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Boton } from "@/shared/ui";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { PaginaCotizaciones, ResumenCotizacion } from "../domain/modelos";
import { AvisoDeshacer } from "./AvisoDeshacer";
import { AvisoError } from "./AvisoError";
import { EstadoVacio } from "./EstadoVacio";
import { TarjetaCotizacion } from "./TarjetaCotizacion";
import { useCambiarArchivo } from "./useCambiarArchivo";
import { useListaCotizaciones } from "./useListaCotizaciones";
import { VistasCotizacion } from "./VistasCotizacion";

export interface ListaCotizacionesProps {
  paginaInicial: PaginaCotizaciones;
  archivadas: boolean;
  casosUso: CasosUsoCotizaciones;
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
}: Readonly<ListaCotizacionesProps>) {
  const {
    tarjetas,
    siguienteCursor,
    cargandoMas,
    error: errorLista,
    anuncio: anuncioLista,
    cargarMas,
    reintentar: reintentarLista,
    quitarTarjeta,
    restaurarTarjetaEnLista,
  } = useListaCotizaciones(paginaInicial, archivadas, casosUso);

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
    async (resumen: ResumenCotizacion, indice: number, archivar: boolean) => {
      const resultado = await cambiarArchivo(resumen.id, archivar);
      if (!resultado) {
        setUltimaAccionFallida({ resumen, indice, archivada: archivar });
        return;
      }

      setUltimaAccionFallida(null);
      quitarTarjeta(resumen.id);
      enfocarTrasQuitar(indice);

      if (archivar) {
        setArchivadaReciente({ resumen, indice });
        setAnuncioAccion("");
      } else {
        setAnuncioAccion("Cotización restaurada.");
      }
    },
    [cambiarArchivo, enfocarTrasQuitar, quitarTarjeta],
  );

  const manejarDeshacer = useCallback(
    async (registro: RegistroArchivado) => {
      const { resumen, indice } = registro;
      const resultado = await cambiarArchivo(resumen.id, false);
      if (!resultado) {
        setUltimaAccionFallida({ resumen, indice, archivada: false });
        return;
      }
      setUltimaAccionFallida(null);
      setArchivadaReciente(null);
      restaurarTarjetaEnLista(resumen, indice);
      setAnuncioAccion("Cotización restaurada.");
    },
    [cambiarArchivo, restaurarTarjetaEnLista],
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
        <EstadoVacio archivadas={archivadas} />
      ) : (
        <ul className="space-y-3">
          {tarjetas.map((resumen, indice) => {
            const nombreCliente = resumen.cliente ?? "Sin cliente";
            const cargandoTarjeta = procesandoId === resumen.id;
            const accion = archivadas ? (
              <Boton
                variante="secundario"
                cargando={cargandoTarjeta}
                disabled={procesandoId !== null}
                aria-label={`Restaurar cotización de ${nombreCliente}`}
                onClick={() => {
                  void ejecutarCambioArchivo(resumen, indice, false);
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
                  void ejecutarCambioArchivo(resumen, indice, true);
                }}
              >
                <Archive className="h-4 w-4" aria-hidden="true" />
                <span>Archivar</span>
              </Boton>
            );

            return (
              <li key={resumen.id}>
                <TarjetaCotizacion
                  resumen={resumen}
                  accion={accion}
                  enlaceRef={(elemento) => {
                    if (elemento) {
                      enlacesRef.current.set(resumen.id, elemento);
                    } else {
                      enlacesRef.current.delete(resumen.id);
                    }
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}

      {errorLista ? <AvisoError error={errorLista} onReintentar={reintentarLista} /> : null}

      {siguienteCursor ? (
        <div className="flex justify-center pt-2">
          <Boton variante="secundario" cargando={cargandoMas} onClick={cargarMas}>
            Cargar más
          </Boton>
        </div>
      ) : null}
    </main>
  );
}
