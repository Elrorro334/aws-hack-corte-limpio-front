import Link from "next/link";
import { Archive, FileText, Plus } from "lucide-react";
import { Tarjeta } from "@/shared/ui";

export interface EstadoVacioProps {
  archivadas: boolean;
}

export function EstadoVacio({ archivadas }: Readonly<EstadoVacioProps>) {
  if (archivadas) {
    return (
      <Tarjeta className="py-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-fondo text-texto-secundario">
          <Archive className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-marca-marino">
          No tienes cotizaciones archivadas
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-texto-secundario">
          Cuando archives una cotización aparecerá aquí y podrás restaurarla en cualquier momento.
        </p>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta className="py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-marca-azul-suave text-marca-azul">
        <FileText className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-marca-marino">
        Aún no tienes cotizaciones
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-texto-secundario">
        Describe el trabajo de vidriería o cancelería y obtén un borrador calculado al instante.
      </p>
      <div className="mt-6 flex justify-center">
        <Link
          href="/cotizar"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-marca-azul px-5 py-2.5 text-sm font-semibold text-superficie transition-colors duration-200 motion-reduce:transition-none hover:bg-marca-azul-oscuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Crear mi primera cotización</span>
        </Link>
      </div>
    </Tarjeta>
  );
}
