import { Info } from "lucide-react";

export function AvisoCatalogoBase() {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-marca-azul/30 bg-marca-azul-suave px-4 py-3 text-sm text-marca-marino"
    >
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-marca-azul" aria-hidden="true" />
      <p>
        Estás usando el catálogo base de Corte Limpio. Ajusta los precios a los de tu taller.
      </p>
    </div>
  );
}
