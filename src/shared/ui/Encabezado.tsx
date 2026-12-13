"use client";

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
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/cotizar"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <svg
            viewBox="0 0 32 32"
            className="h-9 w-9 shrink-0 text-blue-600"
            fill="none"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="26" height="24" rx="4" stroke="currentColor" strokeWidth="2.4" />
            <line x1="16" y1="4" x2="16" y2="28" stroke="currentColor" strokeWidth="2.2" />
            <path d="M8 10L12 14M20 18L24 22" stroke="#ea580c" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900">
              Corte Limpio
            </span>
            <span className="block text-xs font-medium text-slate-600">
              Copiloto de vidriería y aluminio
            </span>
          </div>
        </Link>

        <nav aria-label="Navegación principal" className="flex items-center gap-2">
          <Link
            href="/cotizar"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 transition-colors duration-200 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <span>Nueva cotización</span>
          </Link>
          <button
            type="button"
            disabled={cerrando}
            onClick={manejarCerrarSesion}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{cerrando ? "Saliendo..." : "Cerrar sesión"}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
