"use client";

import Image from "next/image";
import Link from "next/link";
import { LogOut, Plus } from "lucide-react";
import { useState } from "react";

export function Encabezado() {
  const [cerrando, setCerrando] = useState(false);

  async function manejarCerrarSesion() {
    setCerrando(true);
    let destino = new URL("/sesion-cerrada", window.location.origin).toString();
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        const datos = (await res.json()) as { redirectTo?: string };
        if (datos.redirectTo) {
          destino = datos.redirectTo.startsWith("http")
            ? datos.redirectTo
            : new URL(datos.redirectTo, window.location.origin).toString();
        }
      }
    } catch {
      // Si falla la red, redirigimos al cierre local
    }
    window.location.assign(destino);
  }

  return (
    <header className="border-b border-borde bg-superficie">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/cotizar"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie"
        >
          <Image
            src="/isotipo-corte-limpio.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div>
            <span className="block text-base font-bold tracking-tight text-marca-marino">
              Corte Limpio
            </span>
            <span className="block text-xs font-medium text-texto-secundario">
              Copiloto de vidriería y aluminio
            </span>
          </div>
        </Link>

        <nav aria-label="Navegación principal" className="flex items-center gap-2">
          <Link
            href="/cotizar"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-borde bg-fondo px-3 py-2 text-sm font-medium text-texto transition-colors duration-200 hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie"
          >
            <Plus className="h-4 w-4 text-marca-azul" aria-hidden="true" />
            <span>Nueva cotización</span>
          </Link>
          <button
            type="button"
            disabled={cerrando}
            onClick={manejarCerrarSesion}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-texto-secundario transition-colors duration-200 hover:bg-fondo hover:text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{cerrando ? "Saliendo..." : "Cerrar sesión"}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
