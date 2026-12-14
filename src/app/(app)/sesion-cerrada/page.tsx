import Image from "next/image";
import { LogIn } from "lucide-react";
import { Tarjeta } from "@/shared/ui";

export default function SesionCerradaPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-12">
      <Tarjeta className="w-full space-y-4 text-center">
        <Image
          src="/logo-corte-limpio.png"
          alt="Corte Limpio"
          width={160}
          height={113}
          className="mx-auto h-auto w-40"
        />
        <h1 className="text-2xl font-semibold text-marca-marino">Sesión cerrada</h1>
        <p className="text-sm text-texto-secundario">
          Tu sesión se cerró correctamente. Inicia sesión de nuevo para crear o revisar cotizaciones.
        </p>
        <div className="pt-2">
          <a
            href="/api/auth/login?returnTo=/cotizaciones"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-marca-azul px-5 py-2.5 text-sm font-semibold text-superficie transition-colors duration-200 hover:bg-marca-azul-oscuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-fondo"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Iniciar sesión</span>
          </a>
        </div>
      </Tarjeta>
    </main>
  );
}
