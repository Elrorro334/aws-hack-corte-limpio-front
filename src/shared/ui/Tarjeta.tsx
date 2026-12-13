import type { ReactNode } from "react";

export interface TarjetaProps {
  children: ReactNode;
  className?: string;
}

export function Tarjeta({ children, className = "" }: Readonly<TarjetaProps>) {
  return (
    <section
      className={`rounded-xl border border-borde bg-superficie p-5 shadow-xs ${className}`.trim()}
    >
      {children}
    </section>
  );
}
