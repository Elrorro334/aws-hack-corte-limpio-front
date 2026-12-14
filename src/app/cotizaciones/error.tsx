"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Boton, Tarjeta } from "@/shared/ui";

export interface ErrorCotizacionesProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorCotizaciones({ reset }: Readonly<ErrorCotizacionesProps>) {
  return (
    <main>
      <Tarjeta className="py-10 text-center">
        <div
          role="alert"
          className="mx-auto flex max-w-md flex-col items-center space-y-3"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-peligro/10 text-peligro">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold text-marca-marino">
            No pudimos cargar tus cotizaciones
          </h1>
          <p className="text-sm text-texto-secundario">
            Ocurrió un problema temporal al consultar tu historial. Intenta de nuevo en unos
            momentos.
          </p>
          <div className="pt-2">
            <Boton variante="secundario" onClick={reset}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Reintentar</span>
            </Boton>
          </div>
        </div>
      </Tarjeta>
    </main>
  );
}
