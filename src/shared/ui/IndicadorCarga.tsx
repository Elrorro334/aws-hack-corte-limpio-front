import { Loader2 } from "lucide-react";

export interface IndicadorCargaProps {
  mensaje?: string;
}

export function IndicadorCarga({ mensaje = "Cargando..." }: Readonly<IndicadorCargaProps>) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-medium text-blue-900"
    >
      <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
      <span>{mensaje}</span>
    </div>
  );
}
