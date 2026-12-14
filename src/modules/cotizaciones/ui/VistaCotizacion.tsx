"use client";

import Link from "next/link";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Boton, IndicadorCarga, Insignia, Tarjeta } from "@/shared/ui";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { PartidaEntrada } from "../domain/modelos";
import { AvisoArchivada } from "./AvisoArchivada";
import { AvisoError } from "./AvisoError";
import { BotonActualizarPrecios } from "./BotonActualizarPrecios";
import { CotizacionNoEncontrada } from "./CotizacionNoEncontrada";
import { ResumenTotales } from "./ResumenTotales";
import { TablaPartidas } from "./TablaPartidas";
import { useActualizarPartidas } from "./useActualizarPartidas";
import { useCambiarArchivo } from "./useCambiarArchivo";
import { useCatalogo } from "./useCatalogo";
import { useCotizacion } from "./useCotizacion";

export interface VistaCotizacionProps {
  id: string;
  casosUso: CasosUsoCotizaciones;
}

export function VistaCotizacion({ id, casosUso }: Readonly<VistaCotizacionProps>) {
  const { cargando, cotizacion, noEncontrada, error, recargar, actualizarLocal } =
    useCotizacion(casosUso, id);
  const {
    guardando,
    error: errorGuardar,
    esperaSegundos,
    guardar,
  } = useActualizarPartidas(casosUso);
  const {
    procesandoId: procesandoArchivoId,
    error: errorArchivo,
    cambiarArchivo,
  } = useCambiarArchivo(casosUso);
  const catalogo = useCatalogo(casosUso);
  const [copiado, setCopiado] = useState(false);

  if (cargando) {
    return (
      <main className="py-8">
        <IndicadorCarga mensaje="Cargando cotización..." />
      </main>
    );
  }

  if (noEncontrada) {
    return <CotizacionNoEncontrada />;
  }

  if (error || !cotizacion) {
    return (
      <main className="space-y-4">
        <AvisoError
          error={
            error ?? {
              codigo: "ERROR_INTERNO",
              mensaje: "No fue posible cargar la cotización.",
            }
          }
          onReintentar={() => {
            void recargar();
          }}
        />
        <Link
          href="/cotizar"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-marca-azul hover:text-marca-azul-oscuro hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a cotizar</span>
        </Link>
      </main>
    );
  }

  async function manejarActualizarPartidas(partidas: PartidaEntrada[]): Promise<boolean> {
    const actualizada = await guardar(cotizacion!.id, partidas);
    if (!actualizada) {
      return false;
    }
    actualizarLocal(actualizada);
    return true;
  }

  async function manejarCopiarEnlace() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  const estaArchivada = Boolean(cotizacion.archivada);

  async function manejarActualizarPrecios(): Promise<boolean> {
    const actuales: PartidaEntrada[] = cotizacion!.partidas.map((p) => ({
      id: p.id,
      tipoPieza: p.tipoPieza,
      anchoMm: p.anchoMm,
      altoMm: p.altoMm,
      cantidad: p.cantidad,
      lineaAluminio: p.lineaAluminio,
      acabado: p.acabado,
      vidrio: p.vidrio,
      notas: p.notas,
    }));
    return manejarActualizarPartidas(actuales);
  }

  async function manejarRestaurar() {
    const actualizada = await cambiarArchivo(cotizacion!.id, false);
    if (actualizada) {
      actualizarLocal(actualizada);
    }
  }

  return (
    <main className="space-y-6">
      {estaArchivada ? (
        <AvisoArchivada
          procesando={procesandoArchivoId === cotizacion.id}
          onRestaurar={() => {
            void manejarRestaurar();
          }}
        />
      ) : null}

      {errorArchivo ? (
        <AvisoError
          error={errorArchivo}
          onReintentar={() => {
            void manejarRestaurar();
          }}
        />
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-marca-marino">
              Cotización en borrador
            </h1>
            <Insignia tono="neutro" texto="Borrador" />
          </div>
          <p className="break-all text-xs font-medium text-texto-secundario">Folio: {cotizacion.id}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!estaArchivada && cotizacion.partidas.length > 0 ? (
            <BotonActualizarPrecios
              guardando={guardando}
              deshabilitado={esperaSegundos > 0}
              onActualizar={manejarActualizarPrecios}
            />
          ) : null}
          <Boton variante="secundario" onClick={manejarCopiarEnlace}>
            {copiado ? (
              <Check className="h-4 w-4 text-exito" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copiado ? "Enlace copiado" : "Copiar enlace"}</span>
          </Boton>
          <Link
            href="/cotizar"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-borde bg-superficie px-4 py-2 text-sm font-semibold text-texto transition-colors duration-200 hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-fondo"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Nueva cotización</span>
          </Link>
        </div>
      </div>

      <Tarjeta className="space-y-2">
        {cotizacion.cliente ? (
          <p className="text-sm text-texto-secundario">
            <span className="font-semibold text-texto">Cliente:</span> {cotizacion.cliente}
          </p>
        ) : null}
        <p className="text-sm text-texto-secundario">
          <span className="font-semibold text-texto">Solicitud original:</span>{" "}
          {cotizacion.descripcion}
        </p>
      </Tarjeta>

      {errorGuardar ? (
        <AvisoError error={errorGuardar} esperaSegundos={esperaSegundos} />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TablaPartidas
            partidas={cotizacion.partidas}
            guardando={guardando}
            deshabilitarGuardar={esperaSegundos > 0}
            soloLectura={estaArchivada}
            onActualizarPartidas={manejarActualizarPartidas}
            catalogo={catalogo}
          />
        </div>
        <div className="lg:col-span-1">
          <ResumenTotales totales={cotizacion.totales} />
        </div>
      </div>
    </main>
  );
}
