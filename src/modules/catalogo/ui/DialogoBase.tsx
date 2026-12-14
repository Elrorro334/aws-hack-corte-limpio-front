"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export interface DialogoBaseProps {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
}

const SELECTOR_ENFOCABLES =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export function DialogoBase({ titulo, onCerrar, children }: Readonly<DialogoBaseProps>) {
  const tituloId = useId();
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const nodo = contenedorRef.current;
    const enfocables = nodo ? Array.from(nodo.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)) : [];
    (enfocables[0] ?? nodo)?.focus();

    function manejarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        onCerrar();
        return;
      }
      if (evento.key !== "Tab" || !nodo) {
        return;
      }
      const lista = Array.from(nodo.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES));
      if (lista.length === 0) {
        return;
      }
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", manejarTecla);
    return () => {
      document.removeEventListener("keydown", manejarTecla);
      previo?.focus();
    };
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-marca-marino/50 p-4">
      <div
        ref={contenedorRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-borde bg-superficie p-5 shadow-lg focus:outline-none sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-borde pb-3">
          <h2 id={tituloId} className="text-lg font-bold text-marca-marino">
            {titulo}
          </h2>
          <button
            type="button"
            aria-label="Cerrar diálogo"
            onClick={onCerrar}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-texto-secundario transition-colors duration-200 hover:bg-fondo hover:text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
