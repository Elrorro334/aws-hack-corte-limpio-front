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
    "bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-600 disabled:bg-blue-300",
  secundario:
    "bg-white text-slate-900 border border-slate-300 hover:bg-slate-100 focus-visible:ring-slate-500 disabled:text-slate-400",
  peligro:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600 disabled:bg-red-300",
  fantasma:
    "bg-transparent text-slate-700 hover:bg-slate-100 focus-visible:ring-slate-500 disabled:text-slate-400",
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
      className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 disabled:cursor-not-allowed ${ESTILOS_VARIANTE[variante]} ${className}`.trim()}
      {...resto}
    >
      {cargando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}
