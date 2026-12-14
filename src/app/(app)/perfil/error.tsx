"use client";

import { Boton, Tarjeta } from "@/shared/ui";

export default function PerfilError({
  reset,
}: Readonly<{
  error: Error;
  reset: () => void;
}>) {
  return (
    <main className="py-6">
      <Tarjeta className="space-y-3 border-peligro/30 bg-peligro-suave/40">
        <h1 className="text-lg font-bold text-marca-marino">
          No fue posible cargar los datos de tu taller
        </h1>
        <p className="text-sm text-texto-secundario">
          Intenta nuevamente en unos segundos.
        </p>
        <div>
          <Boton onClick={reset}>Reintentar</Boton>
        </div>
      </Tarjeta>
    </main>
  );
}
