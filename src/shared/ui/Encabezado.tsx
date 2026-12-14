"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, FileText, LogOut, Plus, Tags } from "lucide-react";

function estiloEnlaceNav(activo: boolean): string {
  if (activo) {
    return "inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-marca-azul/30 bg-marca-azul-suave px-3 py-2 text-sm font-semibold text-marca-azul transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie";
  }
  return "inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-borde bg-fondo px-3 py-2 text-sm font-medium text-texto transition-colors duration-200 motion-reduce:transition-none hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie";
}

export function Encabezado() {
  const pathname = usePathname();
  const enSesionCerrada = pathname === "/sesion-cerrada";
  const enCotizaciones =
    pathname === "/cotizaciones" || (pathname?.startsWith("/cotizaciones/") ?? false);
  const enCotizar = pathname === "/cotizar" || (pathname?.startsWith("/cotizar/") ?? false);
  const enCatalogo = pathname === "/catalogo" || (pathname?.startsWith("/catalogo/") ?? false);
  const enPerfil = pathname === "/perfil" || (pathname?.startsWith("/perfil/") ?? false);

  const contenidoMarca = (
    <>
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
    </>
  );

  return (
    <header className="border-b border-borde bg-superficie">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {enSesionCerrada ? (
          <div className="flex items-center gap-2.5">{contenidoMarca}</div>
        ) : (
          <Link
            href="/cotizaciones"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie"
          >
            {contenidoMarca}
          </Link>
        )}

        {enSesionCerrada ? null : (
          <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-2">
            <Link
              href="/cotizaciones"
              aria-current={enCotizaciones ? "page" : undefined}
              className={estiloEnlaceNav(enCotizaciones)}
            >
              <FileText className="h-4 w-4 text-marca-azul" aria-hidden="true" />
              <span>Mis cotizaciones</span>
            </Link>
            <Link
              href="/cotizar"
              aria-current={enCotizar ? "page" : undefined}
              className={estiloEnlaceNav(enCotizar)}
            >
              <Plus className="h-4 w-4 text-marca-azul" aria-hidden="true" />
              <span>Nueva cotización</span>
            </Link>
            <Link
              href="/catalogo"
              aria-current={enCatalogo ? "page" : undefined}
              className={estiloEnlaceNav(enCatalogo)}
            >
              <Tags className="h-4 w-4 text-marca-azul" aria-hidden="true" />
              <span>Mi catálogo</span>
            </Link>
            <Link
              href="/perfil"
              aria-current={enPerfil ? "page" : undefined}
              className={estiloEnlaceNav(enPerfil)}
            >
              <Building2 className="h-4 w-4 text-marca-azul" aria-hidden="true" />
              <span>Mi taller</span>
            </Link>
            <a
              href="/api/auth/logout"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-texto-secundario transition-colors duration-200 motion-reduce:transition-none hover:bg-fondo hover:text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-superficie"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}

export const EncabezadoApp = Encabezado;
