import { Tarjeta } from "@/shared/ui";
import type { Totales } from "../domain/modelos";
import { formatearMxn, formatearPorcentajeIva } from "../domain/reglas";

export interface ResumenTotalesProps {
  totales: Totales;
}

export function ResumenTotales({ totales }: Readonly<ResumenTotalesProps>) {
  return (
    <Tarjeta>
      <h2 className="text-base font-semibold text-marca-marino">Resumen de importes</h2>
      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-texto-secundario">Subtotal</dt>
          <dd className="font-medium tabular-nums text-texto">
            {formatearMxn(totales.subtotal)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-texto-secundario">IVA ({formatearPorcentajeIva(totales.ivaTasa)})</dt>
          <dd className="font-medium tabular-nums text-texto">{formatearMxn(totales.iva)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-borde pt-3">
          <dt className="text-base font-semibold text-marca-marino">Total ({totales.moneda})</dt>
          <dd className="text-xl font-bold tabular-nums text-marca-marino">
            {formatearMxn(totales.total)}
          </dd>
        </div>
      </dl>
    </Tarjeta>
  );
}
