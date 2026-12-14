"use client";

import { useRouter } from "next/navigation";
import { Loader2, Mic, MicOff, Paperclip, RefreshCw, Sparkles, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import {
  AvisoDictado,
  LIMITES_IMAGEN,
  cargasGatewayDefecto,
  insertarTextoEnCursor,
  preparadorImagenDefecto,
  reconocedorVozDefecto,
  useDictado,
  useImagenes,
  type CargasGateway,
  type PreparadorImagen,
  type ReconocedorVoz,
} from "@/modules/conversacion";
import { Boton, Campo, IndicadorCarga, Tarjeta } from "@/shared/ui";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import { LONGITUD_MAXIMA_CLIENTE, LONGITUD_MAXIMA_DESCRIPCION } from "../domain/reglas";
import { AvisoError } from "./AvisoError";
import { useGenerarBorrador } from "./useGenerarBorrador";

export interface FormularioDescripcionProps {
  casosUso: CasosUsoCotizaciones;
  preparadorImagen?: PreparadorImagen;
  cargasGateway?: CargasGateway;
  reconocedorVoz?: ReconocedorVoz;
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

export function FormularioDescripcion({
  casosUso,
  preparadorImagen = preparadorImagenDefecto,
  cargasGateway = cargasGatewayDefecto,
  reconocedorVoz = reconocedorVozDefecto,
}: Readonly<FormularioDescripcionProps>) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inputArchivoRef = useRef<HTMLInputElement | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [cliente, setCliente] = useState("");
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const { cargando, error, esperaSegundos, enviar, invalidarClave, limpiarError } =
    useGenerarBorrador(casosUso);

  const {
    imagenes,
    avisoLimite,
    subiendo,
    idsListos,
    agregarArchivos,
    quitarImagen,
    reintentarImagen,
    limpiarTodas,
  } = useImagenes({ preparador: preparadorImagen, cargasGateway });

  const {
    disponible: soportaDictado,
    escuchando,
    textoProvisional,
    errorDictado,
    mostrarAvisoPrivacidad,
    alternarDictado,
    confirmarAvisoPrivacidad,
    cancelarAvisoPrivacidad,
  } = useDictado({
    reconocedor: reconocedorVoz,
    onTextoFinal: (dictado) => {
      const campo = textareaRef.current;
      const inicio = campo?.selectionStart ?? descripcion.length;
      const fin = campo?.selectionEnd ?? inicio;
      const { texto: actualizado, nuevaPosicion } = insertarTextoEnCursor(
        descripcion,
        dictado,
        inicio,
        fin,
      );
      setDescripcion(actualizado.slice(0, LONGITUD_MAXIMA_DESCRIPCION));
      invalidarClave();
      if (errorLocal) setErrorLocal(null);
      if (error) limpiarError();
      requestAnimationFrame(() => {
        if (campo) {
          campo.focus();
          campo.setSelectionRange(nuevaPosicion, nuevaPosicion);
        }
      });
    },
  });

  const longitud = descripcion.trim().length;
  const excedeLimite = descripcion.length > LONGITUD_MAXIMA_DESCRIPCION;
  const errorApiCampo = error?.codigo === "DESCRIPCION_INVALIDA" ? error.mensaje : null;
  const errorCampo = excedeLimite
    ? `Superaste el límite de ${LONGITUD_MAXIMA_DESCRIPCION} caracteres.`
    : errorLocal ?? errorApiCampo;

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorLocal(null);

    if (excedeLimite || subiendo) {
      return;
    }

    if (longitud === 0 && idsListos.length === 0) {
      setErrorLocal("Describe el trabajo que deseas cotizar antes de enviar.");
      return;
    }

    const cotizacion = await enviar(descripcion, cliente, false, idsListos);
    if (cotizacion) {
      limpiarTodas();
      router.push(`/cotizaciones/${cotizacion.id}`);
    }
  }

  async function manejarReintento() {
    const cotizacion = await enviar(descripcion, cliente, true, idsListos);
    if (cotizacion) {
      limpiarTodas();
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
          Describe las ventanas, puertas o canceles en tus propias palabras, dicta por voz o adjunta
          hasta 3 fotos. El copiloto estructura las partidas y calcula precios con el catálogo
          vigente.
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
              ref={textareaRef}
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

          <div aria-live="polite" className="min-h-[1rem] text-xs text-texto-secundario">
            {textoProvisional ? <span>{textoProvisional}</span> : null}
          </div>

          {errorDictado ? (
            <p role="alert" className="text-xs font-medium text-peligro">
              {errorDictado}
            </p>
          ) : null}

          <div className="space-y-2">
            <input
              ref={inputArchivoRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              aria-label="Seleccionar fotos del trabajo"
              onChange={(e) => {
                if (e.target.files) {
                  agregarArchivos(e.target.files);
                  invalidarClave();
                  if (errorLocal) setErrorLocal(null);
                }
                e.target.value = "";
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={cargando || imagenes.length >= LIMITES_IMAGEN.maxPorMensaje}
                aria-label="Adjuntar imágenes"
                onClick={() => inputArchivoRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs font-semibold text-texto transition-colors hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:opacity-50"
              >
                <Paperclip className="h-4 w-4 text-marca-azul" aria-hidden="true" />
                <span>Adjuntar fotos (máx. 3)</span>
              </button>

              {soportaDictado ? (
                <button
                  type="button"
                  disabled={cargando}
                  aria-label="Dictar mensaje"
                  aria-pressed={escuchando}
                  onClick={alternarDictado}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:opacity-50 ${
                    escuchando
                      ? "bg-peligro text-superficie"
                      : "border border-borde bg-superficie text-texto hover:bg-fondo"
                  }`}
                >
                  {escuchando ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4 text-marca-azul" aria-hidden="true" />
                  )}
                  <span>{escuchando ? "Escuchando…" : "Dictar"}</span>
                </button>
              ) : null}
            </div>

            {avisoLimite ? (
              <p role="status" className="text-xs font-medium text-alerta">
                {avisoLimite}
              </p>
            ) : null}

            {imagenes.length > 0 ? (
              <ul aria-label="Imágenes adjuntas" className="grid grid-cols-3 gap-2">
                {imagenes.map((img, idx) => (
                  <li
                    key={img.localId}
                    className="relative overflow-hidden rounded-lg border border-borde bg-fondo p-1.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.previewUrl}
                      alt={`Imagen adjunta ${idx + 1}`}
                      className="h-20 w-full rounded object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Quitar imagen ${idx + 1}`}
                      onClick={() => {
                        quitarImagen(img.localId);
                        invalidarClave();
                      }}
                      className="absolute right-1 top-1 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-marca-marino/80 text-superficie hover:bg-marca-marino"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div className="mt-1 text-xs">
                      {img.estado === "preparando" || img.estado === "subiendo" ? (
                        <span className="inline-flex items-center gap-1 text-texto-secundario">
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          <span>{img.estado === "preparando" ? "Preparando…" : "Subiendo…"}</span>
                        </span>
                      ) : null}
                      {img.estado === "lista" ? (
                        <span className="font-medium text-exito">Lista</span>
                      ) : null}
                      {img.estado === "error" ? (
                        <div className="space-y-1">
                          <p role="alert" className="text-peligro">
                            {img.error}
                          </p>
                          <button
                            type="button"
                            onClick={() => reintentarImagen(img.localId)}
                            className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-marca-azul hover:underline"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            <span>Reintentar</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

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

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            {cargando ? (
              <div className="mr-auto">
                <IndicadorCarga mensaje="Interpretando trabajo y calculando importes..." />
              </div>
            ) : null}

            <Boton
              type="submit"
              cargando={cargando}
              disabled={excedeLimite || esperaSegundos > 0 || subiendo}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{subiendo ? "Subiendo imágenes…" : "Generar cotización"}</span>
            </Boton>
          </div>
        </form>
      </Tarjeta>

      {mostrarAvisoPrivacidad ? (
        <AvisoDictado
          onConfirmar={confirmarAvisoPrivacidad}
          onCancelar={cancelarAvisoPrivacidad}
        />
      ) : null}
    </div>
  );
}
