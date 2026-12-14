import { Download } from "lucide-react";

export interface BotonDescargarPdfProps {
  token: string;
  fijoMovil?: boolean;
}

export function BotonDescargarPdf({
  token,
  fijoMovil = false,
}: Readonly<BotonDescargarPdfProps>) {
  const href = `/c/${encodeURIComponent(token)}/pdf`;

  if (fijoMovil) {
    return (
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-borde bg-superficie/95 p-3 backdrop-blur-xs sm:hidden">
        <a
          href={href}
          download
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-marca-azul px-4 py-2.5 text-sm font-semibold text-superficie shadow-xs transition-colors hover:bg-marca-azul-oscuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Descargar PDF</span>
        </a>
      </div>
    );
  }

  return (
    <a
      href={href}
      download
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-marca-azul px-4 py-2.5 text-sm font-semibold text-superficie shadow-xs transition-colors hover:bg-marca-azul-oscuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      <span>Descargar PDF</span>
    </a>
  );
}
