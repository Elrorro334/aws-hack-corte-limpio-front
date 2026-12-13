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
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <div className="flex items-center gap-1.5 font-semibold">
            <HelpCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>Datos por aclarar para cotizar esta pieza:</span>
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-amber-900">
            {preguntas.map((pregunta, i) => (
              <li key={`${i}-${pregunta}`}>{pregunta}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {materialesFaltantes.length > 0 ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-950">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>Materiales sin precio en el catálogo:</span>
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-red-900">
            {materialesFaltantes.map((mat) => (
              <li key={mat}>{mat}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
