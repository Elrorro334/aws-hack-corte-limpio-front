"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Boton } from "@/shared/ui";

export interface BotonActualizarPreciosProps {
  guardando: boolean;
  deshabilitado?: boolean;
  onActualizar: () => Promise<boolean>;
}

export function BotonActualizarPrecios({
  guardando,
  deshabilitado = false,
  onActualizar,
}: Readonly<BotonActualizarPreciosProps>) {
  const [confirmando, setConfirmando] = useState(false);

  async function confirmar() {
    const ok = await onActualizar();
    if (ok) {
      setConfirmando(false);
    }
  }

  return (
    <>
      <Boton
        variante="secundario"
        disabled={guardando || deshabilitado}
        onClick={() => setConfirmando(true)}
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        <span>Actualizar precios</span>
      </Boton>

      {confirmando ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-marca-marino/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-actualizar-precios"
            className="w-full max-w-md space-y-4 rounded-2xl border border-borde bg-superficie p-5 shadow-lg sm:p-6"
          >
            <h2 id="titulo-actualizar-precios" className="text-lg font-bold text-marca-marino">
              Actualizar precios
            </h2>
            <p className="text-sm text-texto">
              Se recalculará con los precios actuales de tu catálogo.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Boton
                variante="secundario"
                disabled={guardando}
                onClick={() => setConfirmando(false)}
              >
                Cancelar
              </Boton>
              <Boton
                variante="primario"
                cargando={guardando}
                onClick={() => {
                  void confirmar();
                }}
              >
                Confirmar recálculo
              </Boton>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
