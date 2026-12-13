"use client";

import { useEffect, useState } from "react";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import { construirOpcionesCatalogo, type OpcionesCatalogo } from "../domain/catalogo";

const SIN_OPCIONES: OpcionesCatalogo = { lineas: [], acabadosPorLinea: {}, vidrios: [] };

export function useCatalogo(casosUso: CasosUsoCotizaciones): OpcionesCatalogo {
  const [opciones, setOpciones] = useState<OpcionesCatalogo>(SIN_OPCIONES);

  useEffect(() => {
    let activo = true;
    void casosUso.obtenerCatalogo().then((res) => {
      if (activo && res.ok) {
        setOpciones(construirOpcionesCatalogo(res.valor));
      }
    });
    return () => {
      activo = false;
    };
  }, [casosUso]);

  return opciones;
}
