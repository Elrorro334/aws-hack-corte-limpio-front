import type { CotizacionPublica } from "../../domain/modelos";
import { textoVigencia } from "../../domain/reglas";
import { AccionesContacto } from "./AccionesContacto";
import { BotonDescargarPdf } from "./BotonDescargarPdf";
import { TablaPartidasPublica } from "./TablaPartidasPublica";
import { TotalesPublicos } from "./TotalesPublicos";

export interface VistaCotizacionPublicaProps {
  cotizacion: CotizacionPublica;
  token: string;
}

export function VistaCotizacionPublica({
  cotizacion,
  token,
}: Readonly<VistaCotizacionPublicaProps>) {
  return (
    <main className="space-y-6 pb-24 sm:pb-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-marca-azul pb-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-marca-azul">Cotización</h1>
          <p className="text-sm font-semibold text-marca-marino">Folio: {cotizacion.folio}</p>
          <p className="text-xs text-texto-secundario">
            Emitida el {textoVigencia(cotizacion.emitidaEn)} · Válida hasta el{" "}
            {textoVigencia(cotizacion.vigenteHasta)}
          </p>
        </div>
        <div className="hidden sm:block">
          <BotonDescargarPdf token={token} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section
          aria-label="Datos del taller"
          className="rounded-xl border border-borde bg-marca-azul-suave p-4 text-sm text-marca-marino"
        >
          <h2 className="text-xs font-bold uppercase tracking-wide text-marca-azul">De</h2>
          <p className="mt-1 font-bold">{cotizacion.taller.nombre}</p>
          {cotizacion.taller.telefono ? (
            <p className="text-xs text-texto-secundario">Tel. {cotizacion.taller.telefono}</p>
          ) : null}
          {cotizacion.taller.correo ? (
            <p className="text-xs text-texto-secundario">{cotizacion.taller.correo}</p>
          ) : null}
          {cotizacion.taller.ciudad ? (
            <p className="text-xs text-texto-secundario">{cotizacion.taller.ciudad}</p>
          ) : null}
        </section>

        <section
          aria-label="Datos del cliente"
          className="rounded-xl border border-borde bg-marca-azul-suave p-4 text-sm text-marca-marino"
        >
          <h2 className="text-xs font-bold uppercase tracking-wide text-marca-azul">Para</h2>
          <p className="mt-1 font-bold">{cotizacion.cliente}</p>
        </section>
      </div>

      <TablaPartidasPublica partidas={cotizacion.partidas} />

      <TotalesPublicos totales={cotizacion.totales} />

      <p className="text-xs font-medium text-texto-secundario">
        Precios válidos hasta el {textoVigencia(cotizacion.vigenteHasta)}.
      </p>

      {cotizacion.condiciones ? (
        <section
          aria-label="Condiciones comerciales"
          className="rounded-xl border border-borde bg-superficie p-4"
        >
          <h2 className="text-sm font-bold text-marca-marino">Condiciones comerciales</h2>
          <p className="mt-1 whitespace-pre-line text-sm text-texto-secundario">
            {cotizacion.condiciones}
          </p>
        </section>
      ) : null}

      <AccionesContacto telefono={cotizacion.taller.telefono} folio={cotizacion.folio} />

      <p className="border-t border-borde pt-4 text-xs text-texto-secundario">
        Documento informativo. No es un comprobante fiscal (CFDI).
      </p>

      <BotonDescargarPdf token={token} fijoMovil />
    </main>
  );
}
