import type { Metadata } from "next";
import { PantallaListaCotizaciones, type PaginaCotizaciones } from "@/modules/cotizaciones";
import { obtenerListaInicial } from "@/server/cotizaciones/obtenerListaInicial";

export const metadata: Metadata = {
  title: "Mis cotizaciones — Corte Limpio",
};

export interface CotizacionesPageProps {
  searchParams: Promise<{ vista?: string | string[] }>;
}

export default async function CotizacionesPage({ searchParams }: Readonly<CotizacionesPageProps>) {
  const params = await searchParams;
  const archivadas = params.vista === "archivadas";
  const datos = await obtenerListaInicial({ archivadas });

  const paginaInicial: PaginaCotizaciones = {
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
  };

  return <PantallaListaCotizaciones paginaInicial={paginaInicial} archivadas={archivadas} />;
}
