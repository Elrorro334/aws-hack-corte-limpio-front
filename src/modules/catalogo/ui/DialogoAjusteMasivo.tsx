"use client";

import { useState, type FormEvent } from "react";
import type { Result } from "@/shared/core/result";
import { Boton, Campo } from "@/shared/ui";
import type {
  AjusteMasivoResultado,
  CategoriaCatalogo,
  MaterialPersonal,
} from "../domain/modelos";
import { validarPorcentaje } from "../domain/reglas";
import { DialogoBase } from "./DialogoBase";

export interface DialogoAjusteMasivoProps {
  materiales: readonly MaterialPersonal[];
  onAplicar: (
    categoria: CategoriaCatalogo,
    porcentajeTexto: string,
    idempotencyKey: string,
  ) => Promise<Result<AjusteMasivoResultado>>;
  onCerrar: () => void;
}

const ETIQUETA_CATEGORIA: Record<CategoriaCatalogo, string> = {
  vidrio: "Vidrios",
  perfil: "Perfiles",
  mano_obra: "Mano de obra",
};

function formatearPorcentajeConSigno(valor: number): string {
  const signo = valor > 0 ? "+" : "";
  return `${signo}${valor} %`;
}

export function DialogoAjusteMasivo({
  materiales,
  onAplicar,
  onCerrar,
}: Readonly<DialogoAjusteMasivoProps>) {
  const [categoria, setCategoria] = useState<CategoriaCatalogo>("perfil");
  const [porcentajeTexto, setPorcentajeTexto] = useState("");
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [confirmando, setConfirmando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activosEnCategoria = materiales.filter(
    (m) => m.categoria === categoria && m.activo,
  ).length;
  const pctValido = validarPorcentaje(porcentajeTexto);

  function manejarContinuar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!pctValido.ok) {
      setError(pctValido.error.mensaje);
      return;
    }
    setError(null);
    setConfirmando(true);
  }

  async function manejarConfirmar() {
    setError(null);
    setGuardando(true);
    const res = await onAplicar(categoria, porcentajeTexto, idempotencyKey);
    setGuardando(false);
    if (!res.ok) {
      setError(res.error.mensaje);
      return;
    }
    onCerrar();
  }

  return (
    <DialogoBase titulo="Ajuste masivo de precios" onCerrar={onCerrar}>
      {confirmando && pctValido.ok ? (
        <div className="space-y-4">
          <p className="text-sm text-texto">
            Se aplicará{" "}
            <strong className="font-semibold text-marca-marino">
              {formatearPorcentajeConSigno(pctValido.valor)}
            </strong>{" "}
            a{" "}
            <strong className="font-semibold text-marca-marino">
              {activosEnCategoria} materiales activos
            </strong>{" "}
            de {ETIQUETA_CATEGORIA[categoria]}.
          </p>
          {error ? (
            <p role="alert" className="text-sm font-medium text-peligro">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Boton
              variante="secundario"
              disabled={guardando}
              onClick={() => setConfirmando(false)}
            >
              Volver
            </Boton>
            <Boton variante="primario" cargando={guardando} onClick={manejarConfirmar}>
              Confirmar ajuste
            </Boton>
          </div>
        </div>
      ) : (
        <form onSubmit={manejarContinuar} noValidate className="space-y-4">
          <Campo id="ajuste-categoria" etiqueta="Categoría">
            <select
              id="ajuste-categoria"
              value={categoria}
              onChange={(e) => {
                setCategoria(e.target.value as CategoriaCatalogo);
                if (error) setError(null);
              }}
              className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
            >
              <option value="vidrio">Vidrios</option>
              <option value="perfil">Perfiles</option>
              <option value="mano_obra">Mano de obra</option>
            </select>
          </Campo>

          <Campo
            id="ajuste-porcentaje"
            etiqueta="Porcentaje de ajuste (-50 a +100)"
            ayuda="Usa valores positivos para aumentar (ej. +8) o negativos para descontar (ej. -5)."
          >
            <input
              id="ajuste-porcentaje"
              type="text"
              inputMode="decimal"
              value={porcentajeTexto}
              onChange={(e) => {
                setPorcentajeTexto(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Ej. +8"
              className="min-h-[44px] w-full rounded-lg border border-borde bg-superficie px-3 py-2 text-base text-texto focus-visible:border-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul sm:text-sm"
            />
          </Campo>

          {pctValido.ok ? (
            <p className="rounded-lg border border-marca-azul/30 bg-marca-azul-suave px-3 py-2 text-xs font-medium text-marca-marino">
              Se aplicará {formatearPorcentajeConSigno(pctValido.valor)} a {activosEnCategoria}{" "}
              materiales activos de {ETIQUETA_CATEGORIA[categoria]}.
            </p>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm font-medium text-peligro">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Boton variante="secundario" onClick={onCerrar}>
              Cancelar
            </Boton>
            <Boton type="submit" variante="primario">
              Revisar y confirmar
            </Boton>
          </div>
        </form>
      )}
    </DialogoBase>
  );
}
