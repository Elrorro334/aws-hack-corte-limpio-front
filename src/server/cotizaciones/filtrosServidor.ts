import "server-only";
import { z } from "zod";
import {
  MAX_DIAS_RANGO,
  MS_POR_DIA,
  fechaHoyCdmx,
  parsearFechaUtc,
  tieneCaracterControl,
} from "@/shared/core/fechas";

const CURSOR_BUSQUEDA_RE = /^[A-Za-z0-9_-]{1,160}$/;
const ESQUEMA_ESTADO = z.enum(["todas", "completas", "por_completar"]);

function esFechaNoFutura(valor: string, hoy: string): boolean {
  return parsearFechaUtc(valor) !== null && valor <= hoy;
}

function esRangoValido(desde: string, hasta: string): boolean {
  const desdeMs = parsearFechaUtc(desde);
  const hastaMs = parsearFechaUtc(hasta);
  if (desdeMs === null || hastaMs === null) {
    return false;
  }
  return desdeMs <= hastaMs && (hastaMs - desdeMs) / MS_POR_DIA <= MAX_DIAS_RANGO;
}

export const ESQUEMA_BUSQUEDA_SERVIDOR = z
  .object({
    q: z
      .string()
      .min(2)
      .max(80)
      .refine((v) => v.trim().length >= 2)
      .refine((v) => !tieneCaracterControl(v))
      .optional(),
    estado: ESQUEMA_ESTADO.optional(),
    desde: z.string().refine((v) => esFechaNoFutura(v, fechaHoyCdmx())).optional(),
    hasta: z.string().refine((v) => esFechaNoFutura(v, fechaHoyCdmx())).optional(),
    archivadas: z.boolean().optional(),
    limite: z.number().int().min(1).max(50).optional(),
    cursor: z.string().regex(CURSOR_BUSQUEDA_RE).optional(),
  })
  .strict()
  .refine((datos) => {
    if (datos.desde && datos.hasta) {
      return esRangoValido(datos.desde, datos.hasta);
    }
    return true;
  });

export type CuerpoBusquedaValidado = z.infer<typeof ESQUEMA_BUSQUEDA_SERVIDOR>;

export interface FiltrosUrlValidados {
  archivadas: boolean;
  estado: "todas" | "completas" | "por_completar";
  desde?: string;
  hasta?: string;
}

export function parsearFiltrosUrl(params: {
  vista?: string | string[];
  estado?: string | string[];
  desde?: string | string[];
  hasta?: string | string[];
}): FiltrosUrlValidados {
  const archivadas = params.vista === "archivadas";
  const estadoRes =
    typeof params.estado === "string" ? ESQUEMA_ESTADO.safeParse(params.estado) : null;
  const estado = estadoRes?.success ? estadoRes.data : "todas";

  const hoy = fechaHoyCdmx();
  let desde =
    typeof params.desde === "string" && esFechaNoFutura(params.desde, hoy)
      ? params.desde
      : undefined;
  let hasta =
    typeof params.hasta === "string" && esFechaNoFutura(params.hasta, hoy)
      ? params.hasta
      : undefined;

  if (desde && hasta && !esRangoValido(desde, hasta)) {
    desde = undefined;
    hasta = undefined;
  }

  return {
    archivadas,
    estado,
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
  };
}
