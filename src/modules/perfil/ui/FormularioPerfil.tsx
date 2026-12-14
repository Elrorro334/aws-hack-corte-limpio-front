"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { useRef, useState } from "react";
import { Boton, Tarjeta } from "@/shared/ui";
import type { CasosUsoPerfil } from "../application/casosUso";
import type { PerfilTaller } from "../domain/modelos";
import {
  MARCADORES_PERFIL,
  MAX_CIUDAD,
  MAX_CONDICIONES,
  MAX_CORREO,
  MAX_NOMBRE_TALLER,
  MAX_PLANTILLA,
  PLANTILLA_MENSAJE_DEFECTO,
  VIGENCIA_DIAS_DEFECTO,
  agregarParametroCompartir,
  construirVistaPreviaPlantilla,
  sanitizarVolverCotizacion,
  validarPlantillaPerfil,
} from "../domain/reglas";

export interface FormularioPerfilProps {
  perfilInicial: PerfilTaller | null;
  volver?: string | null;
  casosUso: CasosUsoPerfil;
}

const CLASE_INPUT =
  "min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto placeholder:text-texto-secundario focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul";

export function FormularioPerfil({
  perfilInicial,
  volver,
  casosUso,
}: Readonly<FormularioPerfilProps>) {
  const router = useRouter();
  const volverSeguro = sanitizarVolverCotizacion(volver);
  const textareaPlantillaRef = useRef<HTMLTextAreaElement | null>(null);

  const [nombreTaller, setNombreTaller] = useState(perfilInicial?.nombreTaller ?? "");
  const [telefono, setTelefono] = useState(perfilInicial?.telefono ?? "");
  const [correo, setCorreo] = useState(perfilInicial?.correo ?? "");
  const [ciudad, setCiudad] = useState(perfilInicial?.ciudad ?? "");
  const [vigenciaTexto, setVigenciaTexto] = useState(
    String(perfilInicial?.vigenciaDias ?? VIGENCIA_DIAS_DEFECTO),
  );
  const [condiciones, setCondiciones] = useState(perfilInicial?.condiciones ?? "");
  const [plantillaMensaje, setPlantillaMensaje] = useState(
    perfilInicial?.plantillaMensaje ?? PLANTILLA_MENSAJE_DEFECTO,
  );
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [guardadoOk, setGuardadoOk] = useState(false);

  const validacionPlantilla = validarPlantillaPerfil(plantillaMensaje);
  const vistaPrevia = construirVistaPreviaPlantilla(plantillaMensaje, nombreTaller);

  function insertarMarcador(marcador: string) {
    const campo = textareaPlantillaRef.current;
    if (!campo) {
      setPlantillaMensaje((prev) => `${prev}${marcador}`);
      return;
    }
    const inicio = campo.selectionStart ?? plantillaMensaje.length;
    const fin = campo.selectionEnd ?? inicio;
    const siguiente = `${plantillaMensaje.slice(0, inicio)}${marcador}${plantillaMensaje.slice(fin)}`;
    setPlantillaMensaje(siguiente);
    setGuardadoOk(false);
    const nuevaPos = inicio + marcador.length;
    requestAnimationFrame(() => {
      campo.focus();
      campo.setSelectionRange(nuevaPos, nuevaPos);
    });
  }

  async function manejarEnvio(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorFormulario(null);
    setGuardadoOk(false);

    const vigenciaNumero = Number(vigenciaTexto.trim());
    setGuardando(true);
    const resultado = await casosUso.guardarPerfil({
      nombreTaller,
      telefono,
      correo,
      ciudad,
      vigenciaDias: vigenciaNumero,
      condiciones,
      plantillaMensaje,
    });
    setGuardando(false);

    if (!resultado.ok) {
      setErrorFormulario(resultado.error.mensaje);
      return;
    }

    if (volverSeguro) {
      router.push(agregarParametroCompartir(volverSeguro));
      return;
    }

    setTelefono(resultado.valor.telefono ?? "");
    setGuardadoOk(true);
  }

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-marca-marino">
            Datos de mi taller
          </h1>
          <p className="text-sm text-texto-secundario">
            Aparecerán en las cotizaciones que compartas por WhatsApp y en el PDF membretado.
          </p>
        </div>
        {volverSeguro ? (
          <Link
            href={volverSeguro}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-borde bg-superficie px-4 py-2 text-sm font-semibold text-texto transition-colors duration-200 hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a la cotización</span>
          </Link>
        ) : null}
      </div>

      <Tarjeta>
        <form onSubmit={manejarEnvio} noValidate className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="perfil-nombre" className="block text-sm font-medium text-texto">
                Nombre del taller <span className="text-peligro">*</span>
              </label>
              <input
                id="perfil-nombre"
                type="text"
                required
                maxLength={MAX_NOMBRE_TALLER}
                value={nombreTaller}
                onChange={(e) => {
                  setNombreTaller(e.target.value);
                  setGuardadoOk(false);
                }}
                placeholder="Ej. Aluminios y Cristales del Centro"
                className={CLASE_INPUT}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="perfil-telefono" className="block text-sm font-medium text-texto">
                Teléfono (10 dígitos)
              </label>
              <input
                id="perfil-telefono"
                type="tel"
                inputMode="tel"
                value={telefono}
                onChange={(e) => {
                  setTelefono(e.target.value);
                  setGuardadoOk(false);
                }}
                placeholder="55 1234 5678"
                className={CLASE_INPUT}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="perfil-correo" className="block text-sm font-medium text-texto">
                Correo electrónico
              </label>
              <input
                id="perfil-correo"
                type="email"
                maxLength={MAX_CORREO}
                value={correo}
                onChange={(e) => {
                  setCorreo(e.target.value);
                  setGuardadoOk(false);
                }}
                placeholder="contacto@mitaller.mx"
                className={CLASE_INPUT}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="perfil-ciudad" className="block text-sm font-medium text-texto">
                Ciudad
              </label>
              <input
                id="perfil-ciudad"
                type="text"
                maxLength={MAX_CIUDAD}
                value={ciudad}
                onChange={(e) => {
                  setCiudad(e.target.value);
                  setGuardadoOk(false);
                }}
                placeholder="Ciudad de México"
                className={CLASE_INPUT}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="perfil-vigencia" className="block text-sm font-medium text-texto">
                Vigencia de las cotizaciones (días)
              </label>
              <input
                id="perfil-vigencia"
                type="number"
                min={1}
                max={90}
                step={1}
                value={vigenciaTexto}
                onChange={(e) => {
                  setVigenciaTexto(e.target.value);
                  setGuardadoOk(false);
                }}
                className={CLASE_INPUT}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="perfil-condiciones" className="block text-sm font-medium text-texto">
              Condiciones comerciales
            </label>
            <textarea
              id="perfil-condiciones"
              rows={3}
              maxLength={MAX_CONDICIONES}
              value={condiciones}
              onChange={(e) => {
                setCondiciones(e.target.value);
                setGuardadoOk(false);
              }}
              placeholder="Ej. 50 % de anticipo al autorizar. Tiempo de entrega estimado: 10 días hábiles."
              className="w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto placeholder:text-texto-secundario focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
            />
            <p className="text-right text-xs text-texto-secundario">
              {condiciones.length} / {MAX_CONDICIONES}
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="perfil-plantilla" className="block text-sm font-medium text-texto">
              Mensaje para WhatsApp
            </label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Marcadores disponibles">
              {MARCADORES_PERFIL.map((marcador) => (
                <button
                  key={marcador}
                  type="button"
                  onClick={() => insertarMarcador(marcador)}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-borde bg-fondo px-3 py-1.5 text-xs font-semibold text-marca-azul transition-colors hover:bg-marca-azul-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                >
                  + {marcador}
                </button>
              ))}
            </div>
            <textarea
              ref={textareaPlantillaRef}
              id="perfil-plantilla"
              rows={4}
              maxLength={MAX_PLANTILLA}
              value={plantillaMensaje}
              onChange={(e) => {
                setPlantillaMensaje(e.target.value);
                setGuardadoOk(false);
              }}
              aria-invalid={!validacionPlantilla.ok}
              className="w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-sm text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              {!validacionPlantilla.ok ? (
                <p role="alert" className="font-medium text-peligro">
                  {validacionPlantilla.error.mensaje}
                </p>
              ) : (
                <span className="text-texto-secundario">
                  Incluye siempre {"{enlace}"} para que tu cliente pueda abrir la cotización.
                </span>
              )}
              <span className="text-texto-secundario">
                {plantillaMensaje.length} / {MAX_PLANTILLA}
              </span>
            </div>

            <div className="rounded-lg border border-borde bg-marca-azul-suave/50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">
                Vista previa
              </p>
              <p
                aria-label="Vista previa del mensaje"
                className="mt-1 whitespace-pre-line text-sm text-texto"
              >
                {vistaPrevia}
              </p>
            </div>
          </div>

          {errorFormulario ? (
            <div
              role="alert"
              className="rounded-lg border border-peligro/30 bg-peligro-suave px-4 py-3 text-sm text-peligro"
            >
              {errorFormulario}
            </div>
          ) : null}

          {guardadoOk ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-exito/30 bg-exito-suave px-4 py-3 text-sm font-medium text-exito"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Datos del taller guardados.</span>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Boton type="submit" disabled={guardando}>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{guardando ? "Guardando..." : "Guardar datos del taller"}</span>
            </Boton>
          </div>
        </form>
      </Tarjeta>
    </main>
  );
}
