"use client";

import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Boton } from "@/shared/ui";
import type { CompartidoCotizacion } from "../domain/modelos";
import {
  MAX_LONGITUD_MENSAJE,
  armarMensaje,
  asegurarEnlace,
  normalizarTelefono,
  textoVigencia,
  urlWhatsapp,
} from "../domain/reglas";

export interface DialogoCompartirProps {
  compartido: CompartidoCotizacion;
  actualizado: boolean;
  cliente: string;
  folio: string;
  taller: string;
  total: number;
  origenApp: string;
  onNuevoEnlace: () => Promise<CompartidoCotizacion | null>;
  onRevocar: () => Promise<boolean>;
  onCerrar: () => void;
}

function obtenerEnfocables(contenedor: HTMLElement): HTMLElement[] {
  return Array.from(
    contenedor.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

export function DialogoCompartir({
  compartido,
  actualizado,
  cliente,
  folio,
  taller,
  total,
  origenApp,
  onNuevoEnlace,
  onRevocar,
  onCerrar,
}: Readonly<DialogoCompartirProps>) {
  const enlace = `${origenApp.replace(/\/+$/, "")}${compartido.ruta}`;
  const mensajeInicial = armarMensaje(compartido.plantillaMensaje, {
    cliente,
    folio,
    taller,
    total,
    enlace,
  }).slice(0, MAX_LONGITUD_MENSAJE);

  const [mensaje, setMensaje] = useState(mensajeInicial);
  const [telefonoCliente, setTelefonoCliente] = useState("");
  const [errorTelefono, setErrorTelefono] = useState<string | null>(null);
  const [avisoEnlace, setAvisoEnlace] = useState<string | null>(null);
  const [copiadoTipo, setCopiadoTipo] = useState<"enlace" | "mensaje" | null>(null);
  const [confirmacion, setConfirmacion] = useState<"revocar" | "nuevo" | null>(null);
  const [procesando, setProcesando] = useState(false);

  const dialogoRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const timerCopiadoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerCopiadoRef.current) {
        clearTimeout(timerCopiadoRef.current);
      }
    };
  }, []);

  const soportaCompartirNativo =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    function manejarTeclado(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        onCerrar();
        return;
      }
      if (evento.key !== "Tab" || !dialogoRef.current) {
        return;
      }
      const enfocables = obtenerEnfocables(dialogoRef.current);
      if (enfocables.length === 0) {
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", manejarTeclado);
    return () => document.removeEventListener("keydown", manejarTeclado);
  }, [onCerrar]);

  function manejarEnviarWhatsapp() {
    setErrorTelefono(null);
    setAvisoEnlace(null);

    let telefono10: string | undefined;
    const telLimpio = telefonoCliente.trim();
    if (telLimpio.length > 0) {
      const resTel = normalizarTelefono(telLimpio);
      if (!resTel.ok) {
        setErrorTelefono(resTel.error.mensaje);
        return;
      }
      telefono10 = resTel.valor;
    }

    const { mensaje: mensajeFinal, enlaceAgregado } = asegurarEnlace(mensaje, enlace);
    if (enlaceAgregado) {
      setMensaje(mensajeFinal);
      setAvisoEnlace("Agregamos el enlace al final del mensaje");
    }

    const url = urlWhatsapp(mensajeFinal, telefono10);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function copiar(texto: string, tipo: "enlace" | "mensaje") {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoTipo(tipo);
      if (timerCopiadoRef.current) {
        clearTimeout(timerCopiadoRef.current);
      }
      timerCopiadoRef.current = setTimeout(() => setCopiadoTipo(null), 2000);
    } catch {
      setCopiadoTipo(null);
    }
  }

  async function manejarCompartirNativo() {
    if (!soportaCompartirNativo) {
      return;
    }
    const { mensaje: mensajeFinal } = asegurarEnlace(mensaje, enlace);
    const textoSinEnlace = mensajeFinal.replaceAll(enlace, "").trim();
    try {
      await navigator.share({
        title: `Cotización ${folio}`,
        text: textoSinEnlace,
        url: enlace,
      });
    } catch {
      // Cancelación del usuario en la hoja nativa
    }
  }

  async function confirmarNuevoEnlace() {
    setProcesando(true);
    const nuevo = await onNuevoEnlace();
    setProcesando(false);
    setConfirmacion(null);
    if (nuevo) {
      const nuevoEnlaceUrl = `${origenApp.replace(/\/+$/, "")}${nuevo.ruta}`;
      setMensaje(
        armarMensaje(nuevo.plantillaMensaje, {
          cliente,
          folio: nuevo.folio ?? folio,
          taller,
          total: nuevo.total ?? total,
          enlace: nuevoEnlaceUrl,
        }).slice(0, MAX_LONGITUD_MENSAJE),
      );
      setAvisoEnlace("Generamos un enlace nuevo y actualizamos el mensaje.");
    }
  }

  async function confirmarRevocar() {
    setProcesando(true);
    const ok = await onRevocar();
    setProcesando(false);
    if (ok) {
      setConfirmacion(null);
      onCerrar();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-marca-marino/50 p-4">
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialogo-compartir-titulo"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-borde bg-superficie p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              id="dialogo-compartir-titulo"
              className="text-lg font-bold text-marca-marino"
            >
              Compartir cotización
            </h2>
            <p className="text-xs text-texto-secundario">Folio {folio}</p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar diálogo de compartir"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-texto-secundario hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {actualizado ? (
            <p
              role="status"
              className="rounded-lg border border-marca-azul/30 bg-marca-azul-suave px-3 py-2 text-xs font-medium text-marca-azul"
            >
              Actualizamos el enlace con tus últimos cambios
            </p>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="mensaje-compartir" className="block text-sm font-medium text-texto">
              Mensaje para tu cliente
            </label>
            <textarea
              ref={textareaRef}
              id="mensaje-compartir"
              rows={5}
              maxLength={MAX_LONGITUD_MENSAJE}
              value={mensaje}
              onChange={(e) => {
                setMensaje(e.target.value);
                setAvisoEnlace(null);
              }}
              className="w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
            />
            <div className="flex items-center justify-between gap-2 text-xs text-texto-secundario">
              <span>Puedes editar el texto antes de enviarlo.</span>
              <span>
                {mensaje.length} / {MAX_LONGITUD_MENSAJE}
              </span>
            </div>
            {avisoEnlace ? (
              <p role="status" className="text-xs font-medium text-marca-azul">
                {avisoEnlace}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="whatsapp-cliente"
              className="block text-sm font-medium text-texto"
            >
              WhatsApp del cliente (opcional)
            </label>
            <input
              id="whatsapp-cliente"
              type="tel"
              inputMode="tel"
              value={telefonoCliente}
              onChange={(e) => {
                setTelefonoCliente(e.target.value);
                setErrorTelefono(null);
              }}
              placeholder="Ej. 55 1234 5678"
              className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto placeholder:text-texto-secundario focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
            />
            <p className="text-xs text-texto-secundario">
              No guardamos este número. Solo se usa para abrir WhatsApp directo con ese contacto.
            </p>
            {errorTelefono ? (
              <p role="alert" className="text-xs font-medium text-peligro">
                {errorTelefono}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Boton onClick={manejarEnviarWhatsapp} className="flex-1">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Enviar por WhatsApp</span>
            </Boton>
            <Boton
              variante="secundario"
              onClick={() => {
                void copiar(enlace, "enlace");
              }}
            >
              {copiadoTipo === "enlace" ? (
                <Check className="h-4 w-4 text-exito" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copiadoTipo === "enlace" ? "Copiado" : "Copiar enlace"}</span>
            </Boton>
            <Boton
              variante="secundario"
              onClick={() => {
                void copiar(mensaje, "mensaje");
              }}
            >
              {copiadoTipo === "mensaje" ? (
                <Check className="h-4 w-4 text-exito" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copiadoTipo === "mensaje" ? "Copiado" : "Copiar mensaje"}</span>
            </Boton>
            {soportaCompartirNativo ? (
              <Boton
                variante="secundario"
                onClick={() => {
                  void manejarCompartirNativo();
                }}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>Más opciones</span>
              </Boton>
            ) : null}
          </div>

          <div className="rounded-lg border border-borde bg-fondo p-3 text-xs text-texto-secundario">
            <p>
              Enlace activo · vence el {textoVigencia(compartido.expiraEn)} · {compartido.vistas}{" "}
              vistas (incluye vistas previas de WhatsApp)
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <a
                href={enlace}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-marca-azul hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ver como cliente</span>
              </a>
              <button
                type="button"
                disabled={procesando}
                onClick={() => setConfirmacion("nuevo")}
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-texto hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generar enlace nuevo</span>
              </button>
              <button
                type="button"
                disabled={procesando}
                onClick={() => setConfirmacion("revocar")}
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-peligro hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peligro"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dejar de compartir</span>
              </button>
            </div>
          </div>

          {confirmacion === "nuevo" ? (
            <div className="space-y-2 rounded-lg border border-alerta/40 bg-alerta-suave p-3 text-sm">
              <p className="font-medium text-marca-marino">
                El enlace anterior dejará de funcionar
              </p>
              <div className="flex flex-wrap gap-2">
                <Boton
                  disabled={procesando}
                  onClick={() => {
                    void confirmarNuevoEnlace();
                  }}
                >
                  Confirmar enlace nuevo
                </Boton>
                <Boton
                  variante="secundario"
                  disabled={procesando}
                  onClick={() => setConfirmacion(null)}
                >
                  Cancelar
                </Boton>
              </div>
            </div>
          ) : null}

          {confirmacion === "revocar" ? (
            <div className="space-y-2 rounded-lg border border-peligro/40 bg-peligro-suave p-3 text-sm">
              <p className="font-medium text-marca-marino">
                El enlace actual dejará de funcionar para quien lo tenga.
              </p>
              <div className="flex flex-wrap gap-2">
                <Boton
                  variante="peligro"
                  disabled={procesando}
                  onClick={() => {
                    void confirmarRevocar();
                  }}
                >
                  Confirmar dejar de compartir
                </Boton>
                <Boton
                  variante="secundario"
                  disabled={procesando}
                  onClick={() => setConfirmacion(null)}
                >
                  Cancelar
                </Boton>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
