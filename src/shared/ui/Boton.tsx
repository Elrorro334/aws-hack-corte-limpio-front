import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type VarianteBoton = "primario" | "secundario" | "peligro" | "fantasma";

export interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  cargando?: boolean;
  children: ReactNode;
}

const ESTILOS_VARIANTE: Record<VarianteBoton, string> = {
  primario:
    "bg-marca-azul text-superficie hover:bg-marca-azul-oscuro focus-visible:ring-marca-azul disabled:opacity-50",
  secundario:
    "bg-superficie text-texto border border-borde hover:bg-fondo focus-visible:ring-marca-azul disabled:text-texto-secundario disabled:opacity-60",
  peligro:
    "bg-peligro text-superficie hover:bg-peligro/90 focus-visible:ring-peligro disabled:opacity-50",
  fantasma:
    "bg-transparent text-texto-secundario hover:bg-fondo hover:text-texto focus-visible:ring-marca-azul disabled:opacity-50",
};

export function Boton({
  variante = "primario",
  cargando = false,
  disabled,
  className = "",
  type = "button",
  children,
  ...resto
}: Readonly<BotonProps>) {
  const deshabilitado = Boolean(disabled || cargando);

  return (
    <button
      type={type}
      disabled={deshabilitado}
      aria-busy={cargando}
      className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-fondo disabled:cursor-not-allowed ${ESTILOS_VARIANTE[variante]} ${className}`.trim()}
      {...resto}
    >
      {cargando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}
