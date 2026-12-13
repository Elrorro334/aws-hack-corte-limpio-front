import { Loader2 } from "lucide-react";

export interface IndicadorCargaProps {
  mensaje?: string;
}

export function IndicadorCarga({ mensaje = "Cargando..." }: Readonly<IndicadorCargaProps>) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2.5 rounded-lg border border-marca-azul/20 bg-marca-azul-suave px-3.5 py-2 text-sm font-medium text-marca-marino"
    >
      <Loader2 className="h-4 w-4 animate-spin text-marca-azul" aria-hidden="true" />
      <span>{mensaje}</span>
    </div>
  );
}
