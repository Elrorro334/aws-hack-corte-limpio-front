"use client";

import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Boton, Campo, IndicadorCarga, Tarjeta } from "@/shared/ui";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import { LONGITUD_MAXIMA_CLIENTE, LONGITUD_MAXIMA_DESCRIPCION } from "../domain/reglas";
import { AvisoError } from "./AvisoError";
import { useGenerarBorrador } from "./useGenerarBorrador";

export interface FormularioDescripcionProps {
  casosUso: CasosUsoCotizaciones;
}

const EJEMPLOS_RAPIDOS = [
  {
    etiqueta: "Ventanas completas",
    texto: "2 ventanas corredizas de 1.50 x 1.20 aluminio natural línea 2 vidrio claro 6mm",
  },
  {
    etiqueta: "Con dato faltante",
    texto: "Un cancel de baño de 1.20 de ancho en aluminio negro con vidrio templado 10mm",
  },
  {
    etiqueta: "Puerta + fijas",
    texto:
      "Una puerta abatible de 0.90 x 2.10 línea 3 blanco vidrio claro 6mm y 2 ventanas fijas de 1.00 x 1.00 natural línea 2 claro 6mm",
  },
] as const;

export function FormularioDescripcion({ casosUso }: Readonly<FormularioDescripcionProps>) {
  const router = useRouter();
  const [descripcion, setDescripcion] = useState("");
  const [cliente, setCliente] = useState("");
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const { cargando, error, esperaSegundos, enviar, invalidarClave, limpiarError } =
    useGenerarBorrador(casosUso);

  const longitud = descripcion.trim().length;
  const excedeLimite = descripcion.length > LONGITUD_MAXIMA_DESCRIPCION;
  const errorApiCampo = error?.codigo === "DESCRIPCION_INVALIDA" ? error.mensaje : null;
  const errorCampo = excedeLimite
    ? `Superaste el límite de ${LONGITUD_MAXIMA_DESCRIPCION} caracteres.`
    : errorLocal ?? errorApiCampo;

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorLocal(null);

    if (excedeLimite) {
      return;
    }

    if (longitud === 0) {
      setErrorLocal("Describe el trabajo que deseas cotizar antes de enviar.");
      return;
    }

    const cotizacion = await enviar(descripcion, cliente);
    if (cotizacion) {
      router.push(`/cotizaciones/${cotizacion.id}`);
    }
  }

  async function manejarReintento() {
    const cotizacion = await enviar(descripcion, cliente, true);
    if (cotizacion) {
      router.push(`/cotizaciones/${cotizacion.id}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-marca-marino sm:text-3xl">
          Generar cotización asistida
        </h1>
        <p className="max-w-2xl text-base text-texto-secundario">
          Describe las ventanas, puertas o canceles en tus propias palabras. El copiloto estructura
          las partidas, señala datos faltantes y calcula precios con el catálogo vigente.
        </p>
      </div>

      <Tarjeta>
        <form onSubmit={manejarEnvio} noValidate className="space-y-5">
          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wide text-texto-secundario">
              Ejemplos rápidos
            </span>
            <div className="flex flex-wrap gap-2">
              {EJEMPLOS_RAPIDOS.map((ej) => (
                <button
                  key={ej.etiqueta}
                  type="button"
                  disabled={cargando}
                  onClick={() => {
                    setDescripcion(ej.texto);
                    setErrorLocal(null);
                    invalidarClave();
                    limpiarError();
                  }}
                  className="min-h-[44px] cursor-pointer rounded-full border border-borde bg-fondo px-3.5 py-1.5 text-xs font-medium text-texto transition-colors duration-200 hover:border-marca-azul hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {ej.etiqueta}
                </button>
              ))}
            </div>
          </div>

          <Campo
            id="descripcion"
            etiqueta="Descripción del trabajo"
            ayuda={`Incluye tipo de pieza, medidas, línea de aluminio, acabado y vidrio (${descripcion.length}/${LONGITUD_MAXIMA_DESCRIPCION} caracteres).`}
            error={errorCampo}
          >
            <textarea
              id="descripcion"
              name="descripcion"
              rows={5}
              value={descripcion}
              disabled={cargando}
              onChange={(e) => {
                setDescripcion(e.target.value);
                invalidarClave();
                if (errorLocal) setErrorLocal(null);
                if (error) limpiarError();
              }}
              placeholder="Ej. 2 ventanas corredizas de 1.50 x 1.20 aluminio natural línea 2 vidrio claro 6mm"
              aria-invalid={Boolean(errorCampo)}
              aria-describedby="descripcion-ayuda"
              className="w-full rounded-lg border border-borde bg-superficie px-3.5 py-2.5 text-base text-texto placeholder:text-texto-secundario focus:border-marca-azul focus:outline-none focus:ring-2 focus:ring-marca-azul/20 disabled:bg-fondo"
            />
          </Campo>

          <Campo id="cliente" etiqueta="Cliente" opcional>
            <input
              id="cliente"
              name="cliente"
              type="text"
              maxLength={LONGITUD_MAXIMA_CLIENTE}
              value={cliente}
              disabled={cargando}
              onChange={(e) => {
                setCliente(e.target.value);
                invalidarClave();
                if (error) limpiarError();
              }}
              placeholder="Nombre del cliente o referencia"
              className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3.5 py-2 text-base text-texto placeholder:text-texto-secundario focus:border-marca-azul focus:outline-none focus:ring-2 focus:ring-marca-azul/20 disabled:bg-fondo"
            />
          </Campo>

          {error && error.codigo !== "DESCRIPCION_INVALIDA" ? (
            <AvisoError
              error={error}
              esperaSegundos={esperaSegundos}
              onReintentar={manejarReintento}
            />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {cargando ? (
              <IndicadorCarga mensaje="Interpretando trabajo y calculando importes..." />
            ) : (
              <span className="text-xs text-texto-secundario">
                Los importes y el IVA se calculan siempre en el servidor.
              </span>
            )}

            <Boton
              type="submit"
              cargando={cargando}
              disabled={excedeLimite || esperaSegundos > 0}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Generar cotización</span>
            </Boton>
          </div>
        </form>
      </Tarjeta>
    </div>
  );
}
