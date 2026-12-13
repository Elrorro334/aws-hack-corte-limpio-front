import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";
import { Tarjeta } from "@/shared/ui";

export function CotizacionNoEncontrada() {
  return (
    <main className="mx-auto max-w-xl py-10">
      <Tarjeta className="space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-700">
          <FileSearch className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Cotización no encontrada</h1>
        <p className="text-sm text-slate-600">
          No encontramos una cotización con ese identificador o no tienes acceso a ella.
        </p>
        <div className="pt-2">
          <Link
            href="/cotizar"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a cotizar</span>
          </Link>
        </div>
      </Tarjeta>
    </main>
  );
}
