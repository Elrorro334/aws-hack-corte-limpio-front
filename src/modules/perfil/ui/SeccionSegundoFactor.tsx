"use client";

import { ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { ErrorAplicacion } from "@/shared/core/result";
import { Boton, Tarjeta } from "@/shared/ui";
import type { SegundoFactorGateway } from "../application/puertoSegundoFactor";
import type { AltaSegundoFactor, EstadoSegundoFactor } from "../domain/segundoFactor";

export function SeccionSegundoFactor({
  gateway,
}: Readonly<{ gateway: SegundoFactorGateway }>) {
  const [estado, setEstado] = useState<EstadoSegundoFactor | null>(null);
  const [alta, setAlta] = useState<AltaSegundoFactor | null>(null);
  const [codigo, setCodigo] = useState("");
  const [confirmandoBaja, setConfirmandoBaja] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<ErrorAplicacion | null>(null);

  useEffect(() => {
    let vigente = true;
    void gateway.obtener().then((res) => {
      if (!vigente) {
        return;
      }
      if (res.ok) {
        setEstado(res.valor);
      } else {
        setError(res.error);
      }
    });
    return () => {
      vigente = false;
    };
  }, [gateway]);

  async function activar() {
    setError(null);
    setOcupado(true);
    const res = await gateway.iniciar();
    setOcupado(false);
    if (res.ok) {
      setAlta(res.valor);
      setCodigo("");
    } else {
      setError(res.error);
    }
  }

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setOcupado(true);
    const res = await gateway.confirmar(codigo.trim());
    setOcupado(false);
    if (res.ok) {
      setEstado(res.valor);
      setAlta(null);
    } else {
      setError(res.error);
    }
  }

  async function desactivar() {
    setError(null);
    setOcupado(true);
    const res = await gateway.desactivar();
    setOcupado(false);
    setConfirmandoBaja(false);
    if (res.ok) {
      setEstado(res.valor);
    } else {
      setError(res.error);
    }
  }

  if (estado && !estado.disponible) {
    return null;
  }

  return (
    <Tarjeta>
      <section aria-labelledby="segundo-factor-titulo" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="segundo-factor-titulo"
            className="flex items-center gap-2 text-lg font-bold text-marca-marino"
          >
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span>Verificación en dos pasos</span>
          </h2>
          <p className="text-sm text-texto-secundario">
            Opcional. Al activarla, además de tu contraseña se te pedirá un código de tu aplicación
            de autenticación.
          </p>
        </div>

        {estado ? (
          <p role="status" className="text-sm font-semibold text-texto">
            {estado.activo ? "Activada" : "Desactivada"}
          </p>
        ) : null}

        {estado && !estado.activo && !alta ? (
          <Boton onClick={activar} cargando={ocupado}>
            Activar verificación en dos pasos
          </Boton>
        ) : null}

        {alta && estado && !estado.activo ? (
          <form onSubmit={confirmar} noValidate className="space-y-3">
            <p className="text-sm text-texto">
              Agrega esta clave en tu aplicación de autenticación y escribe el código de 6 dígitos.
            </p>
            <p className="break-all rounded-lg border border-borde bg-fondo px-3 py-2 font-mono text-sm text-texto">
              {alta.secreto.replaceAll(/(.{4})(?=.)/g, "$1 ")}
            </p>
            <a
              href={alta.enlace}
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-marca-azul underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
            >
              Abrir en mi aplicación de autenticación
            </a>
            <div className="space-y-1.5">
              <label htmlFor="segundo-factor-codigo" className="block text-sm font-medium text-texto">
                Código de 6 dígitos
              </label>
              <input
                id="segundo-factor-codigo"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className="min-h-[44px] w-40 rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Boton type="submit" cargando={ocupado}>
                Confirmar código
              </Boton>
              <Boton variante="secundario" disabled={ocupado} onClick={() => setAlta(null)}>
                Cancelar
              </Boton>
            </div>
          </form>
        ) : null}

        {estado?.activo && !confirmandoBaja ? (
          <Boton variante="secundario" onClick={() => setConfirmandoBaja(true)}>
            Quitar verificación en dos pasos
          </Boton>
        ) : null}

        {estado?.activo && confirmandoBaja ? (
          <div className="space-y-2">
            <p className="text-sm text-texto">
              Tu cuenta quedará protegida solo con la contraseña. ¿Quieres quitarla?
            </p>
            <div className="flex flex-wrap gap-2">
              <Boton variante="peligro" cargando={ocupado} onClick={desactivar}>
                Sí, quitar
              </Boton>
              <Boton
                variante="secundario"
                disabled={ocupado}
                onClick={() => setConfirmandoBaja(false)}
              >
                Conservar
              </Boton>
            </div>
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="space-y-2 text-sm font-medium text-peligro">
            <p>{error.mensaje}</p>
            {error.codigo === "REAUTENTICACION_REQUERIDA" ? (
              <a
                href="/api/auth/login?returnTo=/perfil&reautenticar=1"
                className="inline-flex min-h-[44px] items-center font-semibold text-marca-azul underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
              >
                Volver a iniciar sesión
              </a>
            ) : null}
          </div>
        ) : null}
      </section>
    </Tarjeta>
  );
}
