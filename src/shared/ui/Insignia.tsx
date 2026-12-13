import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";

type TonoInsignia = "exito" | "alerta" | "peligro" | "neutro";

export interface InsigniaProps {
  tono: TonoInsignia;
  texto: string;
}

const ESTILOS_TONO: Record<TonoInsignia, string> = {
  exito: "border-emerald-200 bg-emerald-50 text-emerald-900",
  alerta: "border-amber-300 bg-amber-50 text-amber-900",
  peligro: "border-red-200 bg-red-50 text-red-900",
  neutro: "border-slate-200 bg-slate-100 text-slate-800",
};

export function Insignia({ tono, texto }: Readonly<InsigniaProps>) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${ESTILOS_TONO[tono]}`}
    >
      {tono === "exito" ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      {tono === "alerta" ? <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      {tono === "peligro" ? <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      <span>{texto}</span>
    </span>
  );
}
