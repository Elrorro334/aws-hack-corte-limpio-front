"use client";

import { SearchX } from "lucide-react";
import { Boton, Tarjeta } from "@/shared/ui";

export interface EstadoSinResultadosProps {
  onLimpiarFiltros: () => void;
}

export function EstadoSinResultados({ onLimpiarFiltros }: Readonly<EstadoSinResultadosProps>) {
  return (
    <Tarjeta className="py-10 text-center">
      <div className="mx-auto flex max-w-md flex-col items-center space-y-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-marca-azul-suave text-marca-azul">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-marca-marino">
          No encontramos cotizaciones con esos filtros
        </h2>
        <p className="text-sm text-texto-secundario">
          Prueba con otro texto o limpia los filtros activos para ver tus cotizaciones.
        </p>
        <div className="pt-2">
          <Boton variante="secundario" onClick={onLimpiarFiltros}>
            Limpiar filtros
          </Boton>
        </div>
      </div>
    </Tarjeta>
  );
}
