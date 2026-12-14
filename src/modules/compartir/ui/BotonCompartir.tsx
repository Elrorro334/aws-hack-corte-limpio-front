"use client";

import { Share2 } from "lucide-react";
import type { RefObject } from "react";

export interface BotonCompartirProps {
  tienePendientes: boolean;
  archivada?: boolean;
  cargando?: boolean;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onClick: () => void;
}

export function BotonCompartir({
  tienePendientes,
  archivada = false,
  cargando = false,
  buttonRef,
  onClick,
}: Readonly<BotonCompartirProps>) {
  const bloqueadoPorPendientes = tienePendientes && !archivada;
  const estilo = bloqueadoPorPendientes
    ? "border border-borde bg-fondo text-texto-secundario hover:bg-marca-azul-suave/40"
    : "bg-marca-azul text-superficie hover:bg-marca-azul-oscuro disabled:opacity-50";

  return (
    <button
      ref={buttonRef}
      type="button"
      disabled={archivada || cargando}
      aria-disabled={bloqueadoPorPendientes ? "true" : undefined}
      onClick={onClick}
      className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-fondo disabled:cursor-not-allowed ${estilo}`}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      <span>{cargando ? "Preparando..." : "Compartir"}</span>
    </button>
  );
}
