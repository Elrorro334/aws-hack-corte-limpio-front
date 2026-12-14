"use client";

import { Boton } from "@/shared/ui";

export interface ErrorCatalogoProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorCatalogo({ reset }: Readonly<ErrorCatalogoProps>) {
  return (
    <main className="space-y-4">
      <div
        role="alert"
        className="space-y-3 rounded-xl border border-peligro/40 bg-peligro/10 p-5 text-texto"
      >
        <h1 className="text-lg font-bold text-marca-marino">
          No pudimos cargar tu catálogo
        </h1>
        <p className="text-sm text-texto-secundario">
          Ocurrió un problema temporal al consultar tus precios. Intenta de nuevo en unos segundos.
        </p>
        <Boton variante="secundario" onClick={reset}>
          Reintentar
        </Boton>
      </div>
    </main>
  );
}
