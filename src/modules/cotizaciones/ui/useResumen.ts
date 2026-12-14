"use client";

import { useCallback, useState } from "react";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { ResumenCotizacionesUsuario } from "../domain/modelos";

export interface EstadoResumen {
  resumen: ResumenCotizacionesUsuario | undefined;
  refrescarResumen: () => Promise<void>;
}

export function useResumen(
  casosUso: CasosUsoCotizaciones,
  resumenInicial?: ResumenCotizacionesUsuario,
): EstadoResumen {
  const [resumen, setResumen] = useState<ResumenCotizacionesUsuario | undefined>(resumenInicial);
  const [inicialAnterior, setInicialAnterior] = useState(resumenInicial);

  if (inicialAnterior !== resumenInicial) {
    setInicialAnterior(resumenInicial);
    setResumen(resumenInicial);
  }

  const refrescarResumen = useCallback(async () => {
    if (!resumen) {
      return;
    }
    const res = await casosUso.obtenerResumen();
    if (res.ok) {
      setResumen(res.valor);
    }
  }, [casosUso, resumen]);

  return { resumen, refrescarResumen };
}
