"use client";

import { Camera, Loader2, Mic, MicOff, Paperclip, RefreshCw, Send, X } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";
import { Boton } from "@/shared/ui";
import type { CargasGateway, PreparadorImagen, ReconocedorVoz } from "../application/puertos";
import {
  LIMITES_IMAGEN,
  MAX_LONGITUD_MENSAJE_CONV,
  UMBRAL_CONTADOR_MENSAJE,
  insertarTextoEnCursor,
} from "../domain/reglas";
import { AvisoDictado } from "./AvisoDictado";
import { useDictado } from "./useDictado";
import { useImagenes } from "./useImagenes";

export interface CompositorProps {
  texto: string;
  onCambiarTexto: (nuevo: string) => void;
  onEnviar: (datos: {
    readonly texto: string;
    readonly imagenes: readonly string[];
    readonly limpiarImagenes: () => void;
  }) => Promise<void> | void;
  deshabilitado?: boolean;
  enviando?: boolean;
  etiquetaEnviar?: string;
  etiquetaArea?: string;
  placeholder?: string;
  preparador: PreparadorImagen;
  cargasGateway: CargasGateway;
  reconocedor: ReconocedorVoz;
  imagenInvalidaId?: string | null;
  onContenidoCambiado?: () => void;
}

function detectarDispositivoTactil(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return Boolean(
    window.matchMedia?.("(pointer: coarse)").matches ||
      (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0),
  );
}

const suscribirNoop = () => () => {};
const detectarEnServidor = () => false;

export function Compositor({
  texto,
  onCambiarTexto,
  onEnviar,
  deshabilitado = false,
  enviando = false,
  etiquetaEnviar = "Enviar",
  etiquetaArea = "Mensaje para el copiloto",
  placeholder = "Escribe o dicta lo que deseas cotizar o ajustar…",
  preparador,
  cargasGateway,
  reconocedor,
  imagenInvalidaId = null,
  onContenidoCambiado,
}: Readonly<CompositorProps>) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inputArchivoRef = useRef<HTMLInputElement | null>(null);
  const inputCamaraRef = useRef<HTMLInputElement | null>(null);
  const esTactil = useSyncExternalStore(
    suscribirNoop,
    detectarDispositivoTactil,
    detectarEnServidor,
  );

  const {
    imagenes,
    avisoLimite,
    subiendo,
    idsListos: idsListosBase,
    agregarArchivos,
    quitarImagen,
    reintentarImagen,
    limpiarTodas,
  } = useImagenes({ preparador, cargasGateway });

  const idsListos = imagenInvalidaId
    ? idsListosBase.filter((id) => id !== imagenInvalidaId)
    : idsListosBase;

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
    reconocedor,
    onTextoFinal: (dictado) => {
      const campo = textareaRef.current;
      const inicio = campo?.selectionStart ?? texto.length;
      const fin = campo?.selectionEnd ?? inicio;
      const { texto: actualizado, nuevaPosicion } = insertarTextoEnCursor(
        texto,
        dictado,
        inicio,
        fin,
      );
      onCambiarTexto(actualizado.slice(0, MAX_LONGITUD_MENSAJE_CONV));
      onContenidoCambiado?.();
      requestAnimationFrame(() => {
        if (campo) {
          campo.focus();
          campo.setSelectionRange(nuevaPosicion, nuevaPosicion);
        }
      });
    },
  });

  const excedeLimite = texto.length > MAX_LONGITUD_MENSAJE_CONV;
  const tieneContenido = texto.trim().length > 0 || idsListos.length > 0;
  const puedeEnviar = !deshabilitado && !enviando && !subiendo && !excedeLimite && tieneContenido;

  function ejecutarEnvio() {
    if (!puedeEnviar) {
      return;
    }
    void onEnviar({
      texto,
      imagenes: idsListos,
      limpiarImagenes: limpiarTodas,
    });
  }

  function manejarTecla(evento: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.key === "Enter" && !evento.shiftKey && !esTactil) {
      evento.preventDefault();
      ejecutarEnvio();
    }
  }

  return (
    <div className="space-y-2.5">
      {imagenes.length > 0 ? (
        <ul aria-label="Imágenes adjuntas" className="grid grid-cols-3 gap-2">
          {imagenes.map((img, indice) => (
            <li
              key={img.localId}
              className="relative overflow-hidden rounded-lg border border-borde bg-fondo p-1.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.previewUrl}
                alt={`Imagen adjunta ${indice + 1}`}
                className="h-20 w-full rounded object-cover"
              />
              <button
                type="button"
                aria-label={`Quitar imagen ${indice + 1}`}
                onClick={() => {
                  quitarImagen(img.localId);
                  onContenidoCambiado?.();
                }}
                className="absolute right-1 top-1 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-marca-marino/80 text-superficie hover:bg-marca-marino focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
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
                {img.estado === "lista" && img.cargaId !== imagenInvalidaId ? (
                  <span className="font-medium text-exito">Lista</span>
                ) : null}
                {img.estado === "error" || (img.cargaId && img.cargaId === imagenInvalidaId) ? (
                  <div className="space-y-1">
                    <p role="alert" className="text-peligro">
                      {img.cargaId && img.cargaId === imagenInvalidaId
                        ? "Esta imagen ya no es válida; vuelve a adjuntarla"
                        : img.error}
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

      {avisoLimite ? (
        <p role="status" className="text-xs font-medium text-alerta">
          {avisoLimite}
        </p>
      ) : null}

      <div className="space-y-1">
        <label htmlFor="compositor-mensaje" className="sr-only">
          {etiquetaArea}
        </label>
        <textarea
          ref={textareaRef}
          id="compositor-mensaje"
          rows={3}
          maxLength={MAX_LONGITUD_MENSAJE_CONV}
          value={texto}
          disabled={deshabilitado || enviando}
          onChange={(e) => {
            onCambiarTexto(e.target.value);
            onContenidoCambiado?.();
          }}
          onKeyDown={manejarTecla}
          placeholder={placeholder}
          className="w-full rounded-lg border border-borde bg-superficie px-3 py-2.5 text-sm text-texto placeholder:text-texto-secundario focus:border-marca-azul focus:outline-none focus:ring-2 focus:ring-marca-azul/20 disabled:bg-fondo"
        />

        <div aria-live="polite" className="min-h-[1rem] text-xs text-texto-secundario">
          {textoProvisional ? <span>{textoProvisional}</span> : null}
        </div>

        {texto.length >= UMBRAL_CONTADOR_MENSAJE ? (
          <p className="text-right text-xs text-texto-secundario">
            {texto.length} / {MAX_LONGITUD_MENSAJE_CONV}
          </p>
        ) : null}
      </div>

      {errorDictado ? (
        <p role="alert" className="text-xs font-medium text-peligro">
          {errorDictado}
        </p>
      ) : null}

      <input
        ref={inputArchivoRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        aria-label="Seleccionar imágenes"
        onChange={(e) => {
          if (e.target.files) {
            agregarArchivos(e.target.files);
            onContenidoCambiado?.();
          }
          e.target.value = "";
        }}
      />

      {esTactil ? (
        <input
          ref={inputCamaraRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          aria-label="Tomar foto con cámara"
          onChange={(e) => {
            if (e.target.files) {
              agregarArchivos(e.target.files);
              onContenidoCambiado?.();
            }
            e.target.value = "";
          }}
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={deshabilitado || enviando || imagenes.length >= LIMITES_IMAGEN.maxPorMensaje}
            aria-label="Adjuntar imágenes"
            onClick={() => inputArchivoRef.current?.click()}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs font-semibold text-texto transition-colors hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:opacity-50"
          >
            <Paperclip className="h-4 w-4 text-marca-azul" aria-hidden="true" />
            <span>Adjuntar</span>
          </button>

          {esTactil ? (
            <button
              type="button"
              disabled={
                deshabilitado || enviando || imagenes.length >= LIMITES_IMAGEN.maxPorMensaje
              }
              aria-label="Tomar foto"
              onClick={() => inputCamaraRef.current?.click()}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs font-semibold text-texto transition-colors hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:opacity-50"
            >
              <Camera className="h-4 w-4 text-marca-azul" aria-hidden="true" />
              <span>Cámara</span>
            </button>
          ) : null}

          {soportaDictado ? (
            <button
              type="button"
              disabled={deshabilitado || enviando}
              aria-label="Dictar mensaje"
              aria-pressed={escuchando}
              onClick={alternarDictado}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:opacity-50 ${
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

        <Boton disabled={!puedeEnviar} cargando={enviando} onClick={ejecutarEnvio}>
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{subiendo ? "Subiendo imágenes…" : etiquetaEnviar}</span>
        </Boton>
      </div>

      {mostrarAvisoPrivacidad ? (
        <AvisoDictado
          onConfirmar={confirmarAvisoPrivacidad}
          onCancelar={cancelarAvisoPrivacidad}
        />
      ) : null}
    </div>
  );
}
