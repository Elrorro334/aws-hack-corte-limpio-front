"use client";

import Link from "next/link";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  AvisoDesactualizado,
  BotonCompartir,
  CampoCliente,
  DialogoCompartir,
  InsigniaCompartida,
  PanelPendientes,
  casosUsoCompartir as casosUsoCompartirDefecto,
  pendientesLocales,
  type CasosUsoCompartir,
  type CompartidoCotizacion,
  type PendienteCompartir,
} from "@/modules/compartir";
import {
  PanelConversacion,
  cargasGatewayDefecto,
  casosUsoConversacionDefecto,
  preparadorImagenDefecto,
  reconocedorVozDefecto,
  type CargasGateway,
  type CasosUsoConversacion,
  type PreparadorImagen,
  type ReconocedorVoz,
  type TurnoConversacion,
} from "@/modules/conversacion";
import {
  casosUsoPerfil as casosUsoPerfilDefecto,
  type CasosUsoPerfil,
  type PerfilTaller,
} from "@/modules/perfil";
import type { ErrorAplicacion } from "@/shared/core/result";
import { Boton, IndicadorCarga, Insignia, Tarjeta } from "@/shared/ui";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion, Partida, PartidaEntrada } from "../domain/modelos";
import { AvisoArchivada } from "./AvisoArchivada";
import { AvisoError } from "./AvisoError";
import { BotonActualizarPrecios } from "./BotonActualizarPrecios";
import { CotizacionNoEncontrada } from "./CotizacionNoEncontrada";
import { ResumenTotales } from "./ResumenTotales";
import { TablaPartidas } from "./TablaPartidas";
import { useActualizarPartidas } from "./useActualizarPartidas";
import { useCambiarArchivo } from "./useCambiarArchivo";
import { useCatalogo } from "./useCatalogo";
import { useCotizacion } from "./useCotizacion";

export interface VistaCotizacionProps {
  id: string;
  casosUso: CasosUsoCotizaciones;
  habilitarCompartir?: boolean;
  habilitarConversacion?: boolean;
  abrirCompartirInicial?: boolean;
  casosUsoCompartir?: CasosUsoCompartir;
  casosUsoPerfil?: CasosUsoPerfil;
  casosUsoConversacion?: CasosUsoConversacion<Cotizacion>;
  preparadorImagen?: PreparadorImagen;
  cargasGateway?: CargasGateway;
  reconocedorVoz?: ReconocedorVoz;
  turnosIniciales?: readonly TurnoConversacion[];
}

function partidaAEntrada(p: Partida): PartidaEntrada {
  return {
    id: p.id,
    tipoPieza: p.tipoPieza,
    anchoMm: p.anchoMm,
    altoMm: p.altoMm,
    cantidad: p.cantidad,
    lineaAluminio: p.lineaAluminio,
    acabado: p.acabado,
    vidrio: p.vidrio,
    notas: p.notas,
  };
}

export function VistaCotizacion({
  id,
  casosUso,
  habilitarCompartir = false,
  habilitarConversacion = false,
  abrirCompartirInicial = false,
  casosUsoCompartir: casosUsoCompartirProp,
  casosUsoPerfil: casosUsoPerfilProp,
  casosUsoConversacion: casosUsoConversacionProp,
  preparadorImagen = preparadorImagenDefecto,
  cargasGateway = cargasGatewayDefecto,
  reconocedorVoz = reconocedorVozDefecto,
  turnosIniciales,
}: Readonly<VistaCotizacionProps>) {
  const compartirActivo = habilitarCompartir || Boolean(casosUsoCompartirProp);
  const conversacionActiva = habilitarConversacion || Boolean(casosUsoConversacionProp);
  const casosCompartir = casosUsoCompartirProp ?? casosUsoCompartirDefecto;
  const casosPerfil = casosUsoPerfilProp ?? casosUsoPerfilDefecto;
  const casosConversacion =
    casosUsoConversacionProp ??
    (casosUsoConversacionDefecto as CasosUsoConversacion<Cotizacion>);

  const { cargando, cotizacion, noEncontrada, error, recargar, actualizarLocal } =
    useCotizacion(casosUso, id);
  const {
    guardando,
    error: errorGuardar,
    esperaSegundos,
    guardar,
  } = useActualizarPartidas(casosUso);
  const {
    procesandoId: procesandoArchivoId,
    error: errorArchivo,
    cambiarArchivo,
  } = useCambiarArchivo(casosUso);
  const catalogo = useCatalogo(casosUso);

  const [copiado, setCopiado] = useState(false);
  const [perfilTaller, setPerfilTaller] = useState<PerfilTaller | null>(null);
  const [perfilCargado, setPerfilCargado] = useState(false);
  const [compartido, setCompartido] = useState<CompartidoCotizacion | null>(null);
  const [preparandoCompartir, setPreparandoCompartir] = useState(false);
  const [actualizandoEnlace, setActualizandoEnlace] = useState(false);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [actualizadoEnDialogo, setActualizadoEnDialogo] = useState(false);
  const [mostrarPendientes, setMostrarPendientes] = useState(false);
  const [pendientesServidor, setPendientesServidor] = useState<readonly PendienteCompartir[] | null>(
    null,
  );
  const [errorCompartir, setErrorCompartir] = useState<ErrorAplicacion | null>(null);
  const [avisoCompartir, setAvisoCompartir] = useState<string | null>(null);
  const [solicitudEdicionCliente, setSolicitudEdicionCliente] = useState(0);
  const [partidasResaltadas, setPartidasResaltadas] = useState<ReadonlySet<string>>(new Set());
  const [partidasPreviasTurno, setPartidasPreviasTurno] = useState<PartidaEntrada[] | null>(null);
  const [deshaciendoTurno, setDeshaciendoTurno] = useState(false);

  const botonCompartirRef = useRef<HTMLButtonElement | null>(null);
  const aperturaInicialEjecutada = useRef(false);
  const timerResaltadoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerResaltadoRef.current) {
        clearTimeout(timerResaltadoRef.current);
      }
    };
  }, []);

  const cotizacionId = cotizacion?.id ?? null;

  useEffect(() => {
    if (!compartirActivo || !cotizacionId) {
      return;
    }
    let activo = true;
    void Promise.all([
      casosPerfil.obtenerPerfil(),
      casosCompartir.obtenerCompartido(cotizacionId),
    ]).then(([resPerfil, resCompartido]) => {
      if (!activo) {
        return;
      }
      if (resPerfil.ok) {
        setPerfilTaller(resPerfil.valor);
      }
      setPerfilCargado(true);
      if (resCompartido.ok) {
        setCompartido(resCompartido.valor);
      }
    });
    return () => {
      activo = false;
    };
  }, [compartirActivo, cotizacionId, casosPerfil, casosCompartir]);

  async function abrirFlujoCompartir() {
    if (!cotizacion) {
      return;
    }
    setErrorCompartir(null);
    setAvisoCompartir(null);

    const locales = pendientesLocales(cotizacion, perfilCargado ? Boolean(perfilTaller) : true);
    if (locales.length > 0) {
      setPendientesServidor(null);
      setMostrarPendientes(true);
      return;
    }

    setPreparandoCompartir(true);
    const res = await casosCompartir.prepararCompartido(cotizacion.id);
    setPreparandoCompartir(false);

    if (!res.ok) {
      if (
        res.error.codigo === "COTIZACION_INCOMPLETA" &&
        res.error.pendientes &&
        res.error.pendientes.length > 0
      ) {
        setPendientesServidor(res.error.pendientes);
        setMostrarPendientes(true);
        return;
      }
      setErrorCompartir(res.error);
      return;
    }

    setPendientesServidor(null);
    setMostrarPendientes(false);
    setCompartido(res.valor.compartido);
    setActualizadoEnDialogo(res.valor.actualizado);
    setDialogoAbierto(true);
  }

  useEffect(() => {
    if (
      !compartirActivo ||
      !abrirCompartirInicial ||
      !cotizacion ||
      !perfilCargado ||
      aperturaInicialEjecutada.current
    ) {
      return;
    }
    aperturaInicialEjecutada.current = true;
    void abrirFlujoCompartir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compartirActivo, abrirCompartirInicial, cotizacion, perfilCargado]);

  if (cargando) {
    return (
      <main className="py-8">
        <IndicadorCarga mensaje="Cargando cotización..." />
      </main>
    );
  }

  if (noEncontrada) {
    return <CotizacionNoEncontrada />;
  }

  if (error || !cotizacion) {
    return (
      <main className="space-y-4">
        <AvisoError
          error={
            error ?? {
              codigo: "ERROR_INTERNO",
              mensaje: "No fue posible cargar la cotización.",
            }
          }
          onReintentar={() => {
            void recargar();
          }}
        />
        <Link
          href="/cotizar"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-marca-azul hover:text-marca-azul-oscuro hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a cotizar</span>
        </Link>
      </main>
    );
  }

  async function manejarActualizarPartidas(partidas: PartidaEntrada[]): Promise<boolean> {
    const actualizada = await guardar(cotizacion!.id, partidas);
    if (!actualizada) {
      return false;
    }
    actualizarLocal(actualizada);
    setPartidasPreviasTurno(null);
    if (compartido) {
      setCompartido((prev) => (prev ? { ...prev, desactualizado: true } : prev));
    }
    return true;
  }

  function manejarTurnoAplicado(actualizada: Cotizacion, idsResaltar: readonly string[]) {
    actualizarLocal(actualizada);
    if (compartido) {
      setCompartido((prev) => (prev ? { ...prev, desactualizado: true } : prev));
    }
    if (idsResaltar.length > 0) {
      setPartidasResaltadas(new Set(idsResaltar));
      if (timerResaltadoRef.current) {
        clearTimeout(timerResaltadoRef.current);
      }
      timerResaltadoRef.current = setTimeout(() => {
        setPartidasResaltadas(new Set());
      }, 3000);
    }
  }

  async function manejarDeshacerTurno(): Promise<boolean> {
    if (!partidasPreviasTurno || partidasPreviasTurno.length === 0) {
      return false;
    }
    setDeshaciendoTurno(true);
    const restaurada = await guardar(cotizacion!.id, partidasPreviasTurno);
    setDeshaciendoTurno(false);
    if (!restaurada) {
      return false;
    }
    actualizarLocal(restaurada);
    setPartidasPreviasTurno(null);
    return true;
  }

  async function manejarCopiarEnlace() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  const estaArchivada = Boolean(cotizacion.archivada);

  async function manejarActualizarPrecios(): Promise<boolean> {
    const actuales: PartidaEntrada[] = cotizacion!.partidas.map((p) => ({
      id: p.id,
      tipoPieza: p.tipoPieza,
      anchoMm: p.anchoMm,
      altoMm: p.altoMm,
      cantidad: p.cantidad,
      lineaAluminio: p.lineaAluminio,
      acabado: p.acabado,
      vidrio: p.vidrio,
      notas: p.notas,
    }));
    return manejarActualizarPartidas(actuales);
  }

  async function manejarRestaurar() {
    const actualizada = await cambiarArchivo(cotizacion!.id, false);
    if (actualizada) {
      actualizarLocal(actualizada);
    }
  }

  async function manejarGuardarCliente(cliente: string): Promise<string | null> {
    const res = await casosCompartir.cambiarCliente(cotizacion!.id, cliente);
    if (!res.ok) {
      return res.error.mensaje;
    }
    actualizarLocal({ ...cotizacion!, cliente: res.valor.cliente ?? cliente });
    return null;
  }

  async function manejarActualizarEnlace() {
    setErrorCompartir(null);
    setActualizandoEnlace(true);
    const res = await casosCompartir.actualizarEnlace(cotizacion!.id);
    setActualizandoEnlace(false);
    if (!res.ok) {
      setErrorCompartir(res.error);
      return;
    }
    setCompartido(res.valor);
  }

  async function manejarNuevoEnlace(): Promise<CompartidoCotizacion | null> {
    const res = await casosCompartir.nuevoEnlace(cotizacion!.id);
    if (!res.ok) {
      setErrorCompartir(res.error);
      return null;
    }
    setCompartido(res.valor);
    return res.valor;
  }

  async function manejarRevocar(): Promise<boolean> {
    const res = await casosCompartir.revocar(cotizacion!.id);
    if (!res.ok) {
      setErrorCompartir(res.error);
      return false;
    }
    setCompartido(null);
    setAvisoCompartir("El enlace dejó de funcionar");
    return true;
  }

  function enfocarPartida(partidaId: string) {
    const elemento = document.getElementById(`partida-${partidaId}`);
    if (elemento) {
      elemento.scrollIntoView?.({ behavior: "smooth", block: "center" });
      elemento.focus();
    }
  }

  const pendientesActuales = pendientesLocales(
    cotizacion,
    perfilCargado ? Boolean(perfilTaller) : true,
  );
  const listaPendientesPanel = pendientesServidor ?? pendientesActuales;
  const folioCompartido = compartido?.folio ?? `CL-${cotizacion.id.slice(0, 8)}`;
  const origenApp = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <main className="space-y-6">
      {estaArchivada ? (
        <AvisoArchivada
          procesando={procesandoArchivoId === cotizacion.id}
          onRestaurar={() => {
            void manejarRestaurar();
          }}
        />
      ) : null}

      {errorArchivo ? (
        <AvisoError
          error={errorArchivo}
          onReintentar={() => {
            void manejarRestaurar();
          }}
        />
      ) : null}

      {compartido?.desactualizado ? (
        <AvisoDesactualizado
          actualizando={actualizandoEnlace}
          onActualizar={() => {
            void manejarActualizarEnlace();
          }}
        />
      ) : null}

      {avisoCompartir ? (
        <p
          role="status"
          className="rounded-xl border border-borde bg-superficie px-4 py-3 text-sm font-medium text-texto"
        >
          {avisoCompartir}
        </p>
      ) : null}

      {errorCompartir ? <AvisoError error={errorCompartir} /> : null}

      {mostrarPendientes ? (
        <PanelPendientes
          cotizacionId={cotizacion.id}
          pendientes={listaPendientesPanel}
          ordenPartidas={cotizacion.partidas.map((p) => p.id)}
          onEnfocarCliente={() => setSolicitudEdicionCliente((n) => n + 1)}
          onEnfocarPartida={enfocarPartida}
          onCerrar={() => setMostrarPendientes(false)}
        />
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-marca-marino">
              Cotización en borrador
            </h1>
            <Insignia tono="neutro" texto="Borrador" />
            {compartido ? <InsigniaCompartida expiraEn={compartido.expiraEn} /> : null}
          </div>
          <p className="break-all text-xs font-medium text-texto-secundario">Folio: {cotizacion.id}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compartirActivo ? (
            <BotonCompartir
              tienePendientes={pendientesActuales.length > 0}
              archivada={estaArchivada}
              cargando={preparandoCompartir}
              buttonRef={botonCompartirRef}
              onClick={() => {
                void abrirFlujoCompartir();
              }}
            />
          ) : null}
          {!estaArchivada && cotizacion.partidas.length > 0 ? (
            <BotonActualizarPrecios
              guardando={guardando}
              deshabilitado={esperaSegundos > 0}
              onActualizar={manejarActualizarPrecios}
            />
          ) : null}
          <Boton variante="secundario" onClick={manejarCopiarEnlace}>
            {copiado ? (
              <Check className="h-4 w-4 text-exito" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copiado ? "Enlace copiado" : "Copiar enlace"}</span>
          </Boton>
          <Link
            href="/cotizar"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-borde bg-superficie px-4 py-2 text-sm font-semibold text-texto transition-colors duration-200 hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul focus-visible:ring-offset-2 focus-visible:ring-offset-fondo"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Nueva cotización</span>
          </Link>
        </div>
      </div>

      <Tarjeta className="space-y-2">
        {compartirActivo ? (
          <CampoCliente
            cliente={cotizacion.cliente}
            soloLectura={estaArchivada}
            solicitudEdicion={solicitudEdicionCliente}
            onGuardar={manejarGuardarCliente}
          />
        ) : cotizacion.cliente ? (
          <p className="text-sm text-texto-secundario">
            <span className="font-semibold text-texto">Cliente:</span> {cotizacion.cliente}
          </p>
        ) : null}
        <p className="text-sm text-texto-secundario">
          <span className="font-semibold text-texto">Solicitud original:</span>{" "}
          {cotizacion.descripcion}
        </p>
      </Tarjeta>

      {errorGuardar ? (
        <AvisoError error={errorGuardar} esperaSegundos={esperaSegundos} />
      ) : null}

      <div
        className={
          conversacionActiva
            ? "grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]"
            : "grid grid-cols-1 gap-6 lg:grid-cols-3"
        }
      >
        <div className={conversacionActiva ? "space-y-6" : "lg:col-span-2"}>
          <TablaPartidas
            partidas={cotizacion.partidas}
            guardando={guardando}
            deshabilitarGuardar={esperaSegundos > 0}
            soloLectura={estaArchivada}
            partidasResaltadas={partidasResaltadas}
            onActualizarPartidas={manejarActualizarPartidas}
            catalogo={catalogo}
          />
          {conversacionActiva ? <ResumenTotales totales={cotizacion.totales} /> : null}
        </div>
        <div className={conversacionActiva ? "" : "lg:col-span-1"}>
          {conversacionActiva ? (
            <PanelConversacion
              cotizacionId={cotizacion.id}
              idsPartidas={cotizacion.partidas.map((p) => p.id)}
              archivada={estaArchivada}
              turnosIniciales={turnosIniciales}
              casosUso={casosConversacion}
              preparador={preparadorImagen}
              cargasGateway={cargasGateway}
              reconocedor={reconocedorVoz}
              puedeDeshacer={Boolean(partidasPreviasTurno)}
              deshaciendo={deshaciendoTurno}
              onAntesDeEnviar={() => {
                setPartidasPreviasTurno(cotizacion.partidas.map(partidaAEntrada));
              }}
              onTurnoAplicado={manejarTurnoAplicado}
              onRecargarCotizacion={recargar}
              onDeshacer={manejarDeshacerTurno}
            />
          ) : (
            <ResumenTotales totales={cotizacion.totales} />
          )}
        </div>
      </div>

      {dialogoAbierto && compartido ? (
        <DialogoCompartir
          compartido={compartido}
          actualizado={actualizadoEnDialogo}
          cliente={cotizacion.cliente ?? ""}
          folio={folioCompartido}
          taller={perfilTaller?.nombreTaller ?? "Mi taller"}
          total={compartido.total ?? cotizacion.totales.total}
          origenApp={origenApp}
          onNuevoEnlace={manejarNuevoEnlace}
          onRevocar={manejarRevocar}
          onCerrar={() => {
            setDialogoAbierto(false);
            botonCompartirRef.current?.focus();
          }}
        />
      ) : null}
    </main>
  );
}
