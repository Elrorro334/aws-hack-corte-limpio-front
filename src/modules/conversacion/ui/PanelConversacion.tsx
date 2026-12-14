"use client";

import { Image as ImageIcon, Loader2, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ZONA_HORARIA_MX } from "@/shared/core/fechas";
import type { ErrorAplicacion } from "@/shared/core/result";
import { Boton, Tarjeta } from "@/shared/ui";
import type { CasosUsoConversacion } from "../application/casosUso";
import type {
  CargasGateway,
  PreparadorImagen,
  ReconocedorVoz,
} from "../application/puertos";
import type { TurnoConversacion } from "../domain/modelos";
import {
  MAX_TURNOS_CONVERSACION,
  fasesProgreso,
  textoChips,
} from "../domain/reglas";
import { Compositor } from "./Compositor";

const FORMATEADOR_HORA_MX = new Intl.DateTimeFormat("es-MX", {
  timeZone: ZONA_HORARIA_MX,
  hour: "2-digit",
  minute: "2-digit",
});

const ULID_EN_TEXTO_RE = /[0-9A-HJKMNP-TV-Z]{26}/;

function formatearHoraMx(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    return "";
  }
  return FORMATEADOR_HORA_MX.format(fecha);
}

export interface PanelConversacionProps<TCotizacion = unknown> {
  cotizacionId: string;
  idsPartidas: readonly string[];
  archivada: boolean;
  turnosIniciales?: readonly TurnoConversacion[];
  maximoTurnosInicial?: number;
  casosUso: CasosUsoConversacion<TCotizacion>;
  preparador: PreparadorImagen;
  cargasGateway: CargasGateway;
  reconocedor: ReconocedorVoz;
  puedeDeshacer: boolean;
  deshaciendo?: boolean;
  onAntesDeEnviar?: () => void;
  onTurnoAplicado: (cotizacion: TCotizacion, idsResaltar: readonly string[]) => void;
  onRecargarCotizacion: () => Promise<void> | void;
  onDeshacer: () => Promise<boolean>;
}

export function PanelConversacion<TCotizacion = unknown>({
  cotizacionId,
  idsPartidas,
  archivada,
  turnosIniciales,
  maximoTurnosInicial = MAX_TURNOS_CONVERSACION,
  casosUso,
  preparador,
  cargasGateway,
  reconocedor,
  puedeDeshacer,
  deshaciendo = false,
  onAntesDeEnviar,
  onTurnoAplicado,
  onRecargarCotizacion,
  onDeshacer,
}: Readonly<PanelConversacionProps<TCotizacion>>) {
  const [turnos, setTurnos] = useState<readonly TurnoConversacion[]>(turnosIniciales ?? []);
  const [maximoTurnos, setMaximoTurnos] = useState(maximoTurnosInicial);
  const [cargandoHistorial, setCargandoHistorial] = useState(turnosIniciales === undefined);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviandoConImagenes, setEnviandoConImagenes] = useState(false);
  const [segundosProgreso, setSegundosProgreso] = useState(0);
  const [conversacionLlena, setConversacionLlena] = useState(false);
  const [errorTurno, setErrorTurno] = useState<ErrorAplicacion | null>(null);
  const [puedeReintentar, setPuedeReintentar] = useState(false);
  const [avisoEstado, setAvisoEstado] = useState<string | null>(null);
  const [imagenInvalidaId, setImagenInvalidaId] = useState<string | null>(null);

  const claveIdempotenciaRef = useRef<string | null>(null);
  const ultimoEnvioRef = useRef<{
    texto: string;
    imagenes: readonly string[];
    limpiarImagenes: () => void;
  } | null>(null);
  const listaRef = useRef<HTMLOListElement | null>(null);
  const estabaAlFinalRef = useRef(true);

  const cargarHistorial = useCallback(async () => {
    const res = await casosUso.listarMensajes(cotizacionId);
    if (res.ok) {
      setTurnos(res.valor.turnos);
      setMaximoTurnos(res.valor.maximoTurnos || MAX_TURNOS_CONVERSACION);
    }
    setCargandoHistorial(false);
  }, [casosUso, cotizacionId]);

  useEffect(() => {
    if (turnosIniciales !== undefined) {
      return;
    }
    let activo = true;
    void casosUso.listarMensajes(cotizacionId).then((res) => {
      if (!activo) {
        return;
      }
      if (res.ok) {
        setTurnos(res.valor.turnos);
        setMaximoTurnos(res.valor.maximoTurnos || MAX_TURNOS_CONVERSACION);
      }
      setCargandoHistorial(false);
    });
    return () => {
      activo = false;
    };
  }, [casosUso, cotizacionId, turnosIniciales]);

  useEffect(() => {
    if (!enviando) {
      return;
    }
    const intervalo = setInterval(() => {
      setSegundosProgreso((s) => s + 1);
    }, 1000);
    return () => clearInterval(intervalo);
  }, [enviando]);

  useEffect(() => {
    const el = listaRef.current;
    if (el && estabaAlFinalRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [turnos.length, enviando]);

  function manejarScroll() {
    const el = listaRef.current;
    if (!el) {
      return;
    }
    estabaAlFinalRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  }

  function invalidarClave() {
    claveIdempotenciaRef.current = null;
    setPuedeReintentar(false);
    setImagenInvalidaId(null);
  }

  async function enviarTurno(
    datos: {
      readonly texto: string;
      readonly imagenes: readonly string[];
      readonly limpiarImagenes: () => void;
    },
    esReintento = false,
  ) {
    setErrorTurno(null);
    setAvisoEstado(null);
    setImagenInvalidaId(null);

    if (!esReintento || !claveIdempotenciaRef.current) {
      claveIdempotenciaRef.current = globalThis.crypto.randomUUID();
    }
    ultimoEnvioRef.current = datos;
    onAntesDeEnviar?.();

    setSegundosProgreso(0);
    setEnviandoConImagenes(datos.imagenes.length > 0);
    setEnviando(true);

    const res = await casosUso.enviarMensaje(cotizacionId, {
      texto: datos.texto,
      imagenes: datos.imagenes,
      idempotencyKey: claveIdempotenciaRef.current,
    });

    setEnviando(false);

    if (!res.ok) {
      if (res.error.codigo === "CONVERSACION_LLENA") {
        setConversacionLlena(true);
        setPuedeReintentar(false);
        return;
      }

      if (res.error.codigo === "IMAGEN_INVALIDA") {
        const coincidencia = ULID_EN_TEXTO_RE.exec(res.error.mensaje);
        setImagenInvalidaId(coincidencia?.[0] ?? datos.imagenes[0] ?? null);
        setErrorTurno(res.error);
        setPuedeReintentar(false);
        return;
      }

      if (res.error.codigo === "COTIZACION_EN_CONFLICTO") {
        setErrorTurno({
          codigo: "COTIZACION_EN_CONFLICTO",
          mensaje: "La cotización cambió en otra pestaña. Revisa y vuelve a enviar.",
        });
        setPuedeReintentar(false);
        invalidarClave();
        await Promise.all([Promise.resolve(onRecargarCotizacion()), cargarHistorial()]);
        return;
      }

      if (res.error.codigo === "LIMITE_EXCEDIDO") {
        const segundos = res.error.reintentarEnSegundos ?? 60;
        const minutos = Math.max(1, Math.ceil(segundos / 60));
        setErrorTurno({
          ...res.error,
          mensaje: `Llegaste al límite de mensajes por hora. Intenta en ${minutos} min`,
        });
        setPuedeReintentar(false);
        return;
      }

      if (res.error.codigo === "CONTENIDO_NO_PERMITIDO") {
        setErrorTurno({
          ...res.error,
          mensaje: "La descripción contiene contenido no permitido.",
        });
        setPuedeReintentar(false);
        return;
      }

      const esRecuperable =
        res.error.codigo === "COPILOTO_NO_DISPONIBLE" ||
        res.error.codigo === "RED_NO_DISPONIBLE" ||
        res.error.codigo === "TIEMPO_AGOTADO";

      setErrorTurno(res.error);
      setPuedeReintentar(esRecuperable);
      if (!esRecuperable) {
        claveIdempotenciaRef.current = null;
      }
      return;
    }

    claveIdempotenciaRef.current = null;
    ultimoEnvioRef.current = null;
    setPuedeReintentar(false);
    setTexto("");
    datos.limpiarImagenes();

    const nuevoTurno = res.valor.mensaje;
    setTurnos((prev) => [...prev, nuevoTurno]);
    const idsResaltar = [...nuevoTurno.cambios.agregadas, ...nuevoTurno.cambios.actualizadas];
    onTurnoAplicado(res.valor.cotizacion, idsResaltar);
  }

  async function manejarDeshacer() {
    setErrorTurno(null);
    const ok = await onDeshacer();
    if (ok) {
      setAvisoEstado("Restauramos las partidas anteriores. El mensaje queda en el historial.");
    }
  }

  const limiteAlcanzado = conversacionLlena || turnos.length >= maximoTurnos;

  return (
    <Tarjeta className="flex flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borde pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-marca-azul" aria-hidden="true" />
          <h2 className="text-base font-bold text-marca-marino">Seguir cotizando</h2>
        </div>
        <span className="text-xs font-medium text-texto-secundario">
          Turno {turnos.length} de {maximoTurnos}
        </span>
      </div>

      <ol
        ref={listaRef}
        role="log"
        aria-live="polite"
        aria-label="Historial de conversación"
        onScroll={manejarScroll}
        className="max-h-96 space-y-3 overflow-y-auto pr-1"
      >
        {cargandoHistorial ? (
          <li className="text-xs text-texto-secundario">Cargando conversación…</li>
        ) : turnos.length === 0 ? (
          <li className="text-xs text-texto-secundario">
            Pide ajustes, agrega piezas o sube fotos para actualizar la cotización.
          </li>
        ) : (
          turnos.map((t) => {
            const chips = textoChips(t.cambios, idsPartidas);
            const hora = formatearHoraMx(t.creadoEn);
            return (
              <li key={`${t.turno}-${t.creadoEn}`} className="space-y-2">
                <div className="ml-6 rounded-xl bg-marca-azul-suave p-3 text-sm text-marca-marino">
                  {t.texto ? <p className="whitespace-pre-line">{t.texto}</p> : null}
                  {t.imagenes > 0 ? (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-marca-azul">
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t.imagenes} {t.imagenes === 1 ? "imagen" : "imágenes"}
                      </span>
                    </p>
                  ) : null}
                  {hora ? (
                    <p className="mt-1 text-right text-[11px] text-texto-secundario">{hora}</p>
                  ) : null}
                </div>

                <div className="mr-6 rounded-xl border border-borde bg-fondo p-3 text-sm text-texto">
                  <p className="whitespace-pre-line">{t.respuesta}</p>
                  {chips.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {chips.map((chip, idx) => (
                        <span
                          key={`${chip}-${idx}`}
                          className="inline-flex rounded-full border border-marca-azul/30 bg-superficie px-2.5 py-0.5 text-xs font-semibold text-marca-azul"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })
        )}

        {enviando ? (
          <li className="mr-6 flex items-center gap-2 rounded-xl border border-borde bg-fondo p-3 text-sm text-texto-secundario">
            <Loader2 className="h-4 w-4 animate-spin text-marca-azul motion-reduce:animate-none" aria-hidden="true" />
            <span>{fasesProgreso(segundosProgreso, enviandoConImagenes)}</span>
          </li>
        ) : null}
      </ol>

      {puedeDeshacer && !archivada ? (
        <div className="flex justify-end">
          <Boton
            variante="secundario"
            disabled={deshaciendo || enviando}
            onClick={() => {
              void manejarDeshacer();
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{deshaciendo ? "Restaurando…" : "Deshacer cambios"}</span>
          </Boton>
        </div>
      ) : null}

      {avisoEstado ? (
        <p
          role="status"
          className="rounded-lg border border-marca-azul/30 bg-marca-azul-suave px-3 py-2 text-xs font-medium text-marca-azul"
        >
          {avisoEstado}
        </p>
      ) : null}

      {errorTurno ? (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-peligro/30 bg-peligro-suave px-3 py-2.5 text-xs text-peligro"
        >
          <p>{errorTurno.mensaje}</p>
          {puedeReintentar ? (
            <Boton
              variante="secundario"
              onClick={() => {
                if (ultimoEnvioRef.current) {
                  void enviarTurno(ultimoEnvioRef.current, true);
                }
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reintentar</span>
            </Boton>
          ) : null}
        </div>
      ) : null}

      {archivada ? (
        <p className="rounded-lg border border-borde bg-fondo p-3 text-xs font-medium text-texto-secundario">
          Restaura la cotización para seguir cotizando
        </p>
      ) : limiteAlcanzado ? (
        <p className="rounded-lg border border-borde bg-fondo p-3 text-xs font-medium text-texto-secundario">
          Esta cotización llegó al máximo de mensajes. Puedes seguir editando las partidas a mano.
        </p>
      ) : (
        <Compositor
          texto={texto}
          onCambiarTexto={setTexto}
          onEnviar={(datos) => enviarTurno(datos, false)}
          deshabilitado={archivada || limiteAlcanzado}
          enviando={enviando}
          preparador={preparador}
          cargasGateway={cargasGateway}
          reconocedor={reconocedor}
          imagenInvalidaId={imagenInvalidaId}
          onContenidoCambiado={invalidarClave}
        />
      )}
    </Tarjeta>
  );
}
