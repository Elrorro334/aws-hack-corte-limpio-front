import Link from "next/link";

export interface VistasCotizacionProps {
  archivadas: boolean;
}

const CLASE_BASE =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-fondo";

export function VistasCotizacion({ archivadas }: Readonly<VistasCotizacionProps>) {
  return (
    <nav aria-label="Vistas de cotizaciones" className="flex flex-wrap items-center gap-2">
      <Link
        href="/cotizaciones"
        scroll={false}
        aria-current={!archivadas ? "page" : undefined}
        className={`${CLASE_BASE} ${
          !archivadas
            ? "bg-marca-azul text-superficie"
            : "border border-borde bg-superficie text-texto hover:bg-marca-azul-suave hover:text-marca-azul"
        }`}
      >
        Activas
      </Link>
      <Link
        href="/cotizaciones?vista=archivadas"
        scroll={false}
        aria-current={archivadas ? "page" : undefined}
        className={`${CLASE_BASE} ${
          archivadas
            ? "bg-marca-azul text-superficie"
            : "border border-borde bg-superficie text-texto hover:bg-marca-azul-suave hover:text-marca-azul"
        }`}
      >
        Archivadas
      </Link>
    </nav>
  );
}
