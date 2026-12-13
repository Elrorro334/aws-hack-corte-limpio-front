"use client";

import { Boton } from "@/shared/ui";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { PaginaCotizaciones } from "../domain/modelos";
import { AvisoError } from "./AvisoError";
import { EstadoVacio } from "./EstadoVacio";
import { TarjetaCotizacion } from "./TarjetaCotizacion";
import { useListaCotizaciones } from "./useListaCotizaciones";
import { VistasCotizacion } from "./VistasCotizacion";

export interface ListaCotizacionesProps {
  paginaInicial: PaginaCotizaciones;
  archivadas: boolean;
  casosUso: CasosUsoCotizaciones;
}

export function ListaCotizaciones({
  paginaInicial,
  archivadas,
  casosUso,
}: Readonly<ListaCotizacionesProps>) {
  const { tarjetas, siguienteCursor, cargandoMas, error, anuncio, cargarMas, reintentar } =
    useListaCotizaciones(paginaInicial, archivadas, casosUso);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-marca-marino sm:text-3xl">
            Mis cotizaciones
          </h1>
          <p className="mt-1 text-sm text-texto-secundario">
            Consulta, retoma y organiza tus cotizaciones recientes.
          </p>
        </div>
        <VistasCotizacion archivadas={archivadas} />
      </div>

      <div aria-live="polite" className="sr-only">
        {anuncio}
      </div>

      {tarjetas.length === 0 ? (
        <EstadoVacio archivadas={archivadas} />
      ) : (
        <ul className="space-y-3">
          {tarjetas.map((resumen) => (
            <li key={resumen.id}>
              <TarjetaCotizacion resumen={resumen} />
            </li>
          ))}
        </ul>
      )}

      {error ? <AvisoError error={error} onReintentar={reintentar} /> : null}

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
