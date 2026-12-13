import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";

type TonoInsignia = "exito" | "alerta" | "peligro" | "neutro";

export interface InsigniaProps {
  tono: TonoInsignia;
  texto: string;
}

const ESTILOS_TONO: Record<TonoInsignia, string> = {
  exito: "border-exito/40 bg-exito/10 text-texto",
  alerta: "border-alerta/40 bg-alerta/10 text-texto",
  peligro: "border-peligro/40 bg-peligro/10 text-texto",
  neutro: "border-borde bg-fondo text-texto",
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
