import type { Metadata } from "next";
import {
  PantallaListaCotizaciones,
  type PaginaInicialBusqueda,
  type ResumenCotizacionesUsuario,
} from "@/modules/cotizaciones";
import { parsearFiltrosUrl } from "@/server/cotizaciones/filtrosServidor";
import { obtenerListaInicial } from "@/server/cotizaciones/obtenerListaInicial";
import { obtenerResumen } from "@/server/cotizaciones/obtenerResumen";

export const metadata: Metadata = {
  title: "Mis cotizaciones — Corte Limpio",
};

export interface CotizacionesPageProps {
  searchParams: Promise<{
    vista?: string | string[];
    estado?: string | string[];
    desde?: string | string[];
    hasta?: string | string[];
  }>;
}

export default async function CotizacionesPage({ searchParams }: Readonly<CotizacionesPageProps>) {
  const params = await searchParams;
  const filtrosUrl = parsearFiltrosUrl(params);

  const [resumenDatos, datos] = await Promise.all([
    obtenerResumen(),
    obtenerListaInicial(filtrosUrl),
  ]);

  const resumenInicial: ResumenCotizacionesUsuario = {
    activas: resumenDatos.activas,
    archivadas: resumenDatos.archivadas,
    porCompletar: resumenDatos.porCompletar,
    completo: resumenDatos.completo,
    mes: {
      periodo: resumenDatos.mes.periodo,
      cotizaciones: resumenDatos.mes.cotizaciones,
      totalCotizado: resumenDatos.mes.totalCotizado,
      moneda: resumenDatos.mes.moneda,
    },
  };

  const paginaInicial: PaginaInicialBusqueda = {
    cotizaciones: datos.cotizaciones.map((item) => ({
      id: item.id,
      cliente: item.cliente ?? null,
      descripcionCorta: item.descripcionCorta,
      estado: item.estado,
      archivada: item.archivada,
      numeroPartidas: item.numeroPartidas,
      partidasPendientes: item.partidasPendientes,
      total: item.total,
      moneda: item.moneda,
      creadaEn: item.creadaEn,
      actualizadaEn: item.actualizadaEn ?? null,
    })),
    ...(datos.siguienteCursor ? { siguienteCursor: datos.siguienteCursor } : {}),
    ...(datos.revisionCompleta !== undefined ? { revisionCompleta: datos.revisionCompleta } : {}),
  };

  return (
    <PantallaListaCotizaciones
      paginaInicial={paginaInicial}
      archivadas={filtrosUrl.archivadas}
      resumenInicial={resumenInicial}
      filtrosIniciales={filtrosUrl}
    />
  );
}
