import { Tarjeta } from "@/shared/ui";
import type { Totales } from "../domain/modelos";
import { formatearMxn, formatearPorcentajeIva } from "../domain/reglas";

export interface ResumenTotalesProps {
  totales: Totales;
}

export function ResumenTotales({ totales }: Readonly<ResumenTotalesProps>) {
  return (
    <Tarjeta>
      <h2 className="text-base font-semibold text-slate-900">Resumen de importes</h2>
      <dl className="mt-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-slate-600">Subtotal</dt>
          <dd className="font-medium tabular-nums text-slate-900">
            {formatearMxn(totales.subtotal)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-slate-600">IVA ({formatearPorcentajeIva(totales.ivaTasa)})</dt>
          <dd className="font-medium tabular-nums text-slate-900">{formatearMxn(totales.iva)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-3">
          <dt className="text-base font-semibold text-slate-900">Total ({totales.moneda})</dt>
          <dd className="text-xl font-bold tabular-nums text-slate-900">
            {formatearMxn(totales.total)}
          </dd>
        </div>
      </dl>
    </Tarjeta>
  );
}
