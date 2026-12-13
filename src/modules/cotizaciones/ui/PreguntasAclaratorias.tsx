import { AlertTriangle, HelpCircle } from "lucide-react";
import type { EstadoPartida } from "../domain/modelos";

export interface PreguntasAclaratoriasProps {
  estado: EstadoPartida;
  preguntas: string[];
  materialesFaltantes: string[];
}

export function PreguntasAclaratorias({
  estado,
  preguntas,
  materialesFaltantes,
}: Readonly<PreguntasAclaratoriasProps>) {
  if (estado === "completa" || (preguntas.length === 0 && materialesFaltantes.length === 0)) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2">
      {preguntas.length > 0 ? (
        <div className="rounded-lg border border-alerta/40 bg-alerta/10 p-3 text-sm text-texto">
          <div className="flex items-center gap-1.5 font-semibold">
            <HelpCircle className="h-4 w-4 shrink-0 text-alerta" aria-hidden="true" />
            <span>Datos por aclarar para cotizar esta pieza:</span>
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-texto">
            {preguntas.map((pregunta, i) => (
              <li key={`${i}-${pregunta}`}>{pregunta}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {materialesFaltantes.length > 0 ? (
        <div className="rounded-lg border border-peligro/30 bg-peligro/10 p-3 text-sm text-texto">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-peligro" aria-hidden="true" />
            <span>Materiales sin precio en el catálogo:</span>
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-texto">
            {materialesFaltantes.map((mat) => (
              <li key={mat}>{mat}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
