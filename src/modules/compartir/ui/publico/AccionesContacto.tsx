import { MessageCircle, Phone } from "lucide-react";

export interface AccionesContactoProps {
  telefono?: string;
  folio: string;
}

export function AccionesContacto({ telefono, folio }: Readonly<AccionesContactoProps>) {
  if (!telefono) {
    return null;
  }

  const urlWa = `https://wa.me/52${telefono}?text=${encodeURIComponent(
    `Hola, vi la cotización ${folio}`,
  )}`;

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={urlWa}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-marca-azul/30 bg-marca-azul-suave px-4 py-2 text-sm font-semibold text-marca-azul transition-colors hover:bg-marca-azul hover:text-superficie focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>Escribir por WhatsApp</span>
      </a>
      <a
        href={`tel:+52${telefono}`}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-borde bg-superficie px-4 py-2 text-sm font-semibold text-texto transition-colors hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
      >
        <Phone className="h-4 w-4" aria-hidden="true" />
        <span>Llamar</span>
      </a>
    </div>
  );
}
