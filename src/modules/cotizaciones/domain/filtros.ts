import {
  MAX_DIAS_RANGO,
  MS_POR_DIA,
  fechaHoyCdmx,
  parsearFechaUtc,
  tieneCaracterControl,
} from "@/shared/core/fechas";
import { exito, fallo, type Result } from "@/shared/core/result";
import type { AtajoFecha, FiltrosCotizaciones } from "./modelos";

export { MAX_DIAS_RANGO, fechaHoyCdmx };
export const MIN_LONGITUD_Q = 2;
export const MAX_LONGITUD_Q = 80;

const PERIODO_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const MESES_ES: readonly string[] = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function pad2(valor: number): string {
  return String(valor).padStart(2, "0");
}

export function esFechaIsoValida(valor: string): boolean {
  return parsearFechaUtc(valor) !== null;
}

export function rangoAtajo(
  atajo: AtajoFecha,
  ahora: Date = new Date(),
): { desde: string; hasta: string } {
  const hoy = fechaHoyCdmx(ahora);
  const [anioStr, mesStr, diaStr] = hoy.split("-");
  const anio = Number(anioStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);

  if (atajo === "este_mes") {
    return { desde: `${anioStr}-${mesStr}-01`, hasta: hoy };
  }

  if (atajo === "mes_pasado") {
    const anioAnterior = mes === 1 ? anio - 1 : anio;
    const mesAnterior = mes === 1 ? 12 : mes - 1;
    const ultimoDia = new Date(Date.UTC(anioAnterior, mesAnterior, 0)).getUTCDate();
    return {
      desde: `${anioAnterior}-${pad2(mesAnterior)}-01`,
      hasta: `${anioAnterior}-${pad2(mesAnterior)}-${pad2(ultimoDia)}`,
    };
  }

  const inicio = new Date(Date.UTC(anio, mes - 1, dia - 89));
  return {
    desde: `${inicio.getUTCFullYear()}-${pad2(inicio.getUTCMonth() + 1)}-${pad2(inicio.getUTCDate())}`,
    hasta: hoy,
  };
}

export function nombreMes(periodo: string): string {
  const coincidencia = PERIODO_RE.exec(periodo);
  if (!coincidencia) {
    return periodo;
  }
  const indice = Number(coincidencia[1]) - 1;
  return MESES_ES[indice] ?? periodo;
}

export function textoContador(cantidad: number, completo: boolean): string {
  return completo ? String(cantidad) : `Más de ${cantidad}`;
}

export function tieneFiltrosActivos(filtros: FiltrosCotizaciones): boolean {
  const qLimpia = filtros.q?.trim() ?? "";
  return Boolean(
    qLimpia.length >= MIN_LONGITUD_Q ||
      (filtros.estado && filtros.estado !== "todas") ||
      filtros.desde ||
      filtros.hasta,
  );
}

export function validarFiltros(
  filtros: FiltrosCotizaciones,
  ahora: Date = new Date(),
): Result<FiltrosCotizaciones> {
  const resultado: FiltrosCotizaciones = {};

  if (filtros.q !== undefined) {
    const qLimpia = filtros.q.trim();
    if (qLimpia.length > 0) {
      if (qLimpia.length < MIN_LONGITUD_Q || qLimpia.length > MAX_LONGITUD_Q) {
        return fallo({
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "El texto de búsqueda debe tener entre 2 y 80 caracteres.",
        });
      }
      if (tieneCaracterControl(qLimpia)) {
        return fallo({
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "El texto de búsqueda contiene caracteres no permitidos.",
        });
      }
      resultado.q = qLimpia;
    }
  }

  if (filtros.estado !== undefined) {
    resultado.estado = filtros.estado;
  }

  if (filtros.archivadas !== undefined) {
    resultado.archivadas = filtros.archivadas;
  }

  const hoy = fechaHoyCdmx(ahora);
  let desdeMs: number | null = null;
  let hastaMs: number | null = null;

  if (filtros.desde !== undefined && filtros.desde !== "") {
    desdeMs = parsearFechaUtc(filtros.desde);
    if (desdeMs === null) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha inicial no es válida.",
      });
    }
    if (filtros.desde > hoy) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha inicial no puede ser posterior a hoy.",
      });
    }
    resultado.desde = filtros.desde;
  }

  if (filtros.hasta !== undefined && filtros.hasta !== "") {
    hastaMs = parsearFechaUtc(filtros.hasta);
    if (hastaMs === null) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha final no es válida.",
      });
    }
    if (filtros.hasta > hoy) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha final no puede ser posterior a hoy.",
      });
    }
    resultado.hasta = filtros.hasta;
  }

  if (desdeMs !== null && hastaMs !== null) {
    if (desdeMs > hastaMs) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha inicial no puede ser posterior a la final.",
      });
    }
    const diferenciaDias = (hastaMs - desdeMs) / MS_POR_DIA;
    if (diferenciaDias > MAX_DIAS_RANGO) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: `El rango de fechas no puede superar ${MAX_DIAS_RANGO} días.`,
      });
    }
  }

  return exito(resultado);
}
