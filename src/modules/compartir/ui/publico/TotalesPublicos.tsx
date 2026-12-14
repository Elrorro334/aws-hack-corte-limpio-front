import { formatearMxn } from "@/shared/core/moneda";
import type { TotalesPublicos as TotalesPublicosModelo } from "../../domain/modelos";

export interface TotalesPublicosProps {
  totales: TotalesPublicosModelo;
}

export function TotalesPublicos({ totales }: Readonly<TotalesPublicosProps>) {
  const porcentajeIva = Math.round(totales.ivaTasa * 100);

  return (
    <section
      aria-label="Resumen de importes"
      className="ml-auto w-full max-w-xs rounded-xl border border-borde bg-superficie p-4 shadow-2xs"
    >
      <dl className="space-y-2 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-texto-secundario">Subtotal</dt>
          <dd className="font-medium tabular-nums text-texto">
            {formatearMxn(totales.subtotal)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-texto-secundario">IVA ({porcentajeIva} %)</dt>
          <dd className="font-medium tabular-nums text-texto">{formatearMxn(totales.iva)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-borde pt-2 text-base font-bold text-marca-marino">
          <dt>Total ({totales.moneda})</dt>
          <dd className="tabular-nums">{formatearMxn(totales.total)}</dd>
        </div>
      </dl>
    </section>
  );
}
