import { exito, fallo, type Result } from "@/shared/core/result";

export const LONGITUD_MAXIMA_DESCRIPCION = 2000;
export const LONGITUD_MAXIMA_CLIENTE = 120;
export const ZONA_HORARIA_MX = "America/Mexico_City";

const FORMATEADOR_MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const FORMATEADOR_FECHA_ABSOLUTA = new Intl.DateTimeFormat("es-MX", {
  timeZone: ZONA_HORARIA_MX,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const FORMATEADOR_FECHA_CORTA = new Intl.DateTimeFormat("es-MX", {
  timeZone: ZONA_HORARIA_MX,
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function validarDescripcion(descripcion: string): Result<string> {
  const limpia = descripcion.trim();
  if (limpia.length === 0) {
    return fallo({
      codigo: "DESCRIPCION_INVALIDA",
      mensaje: "Describe el trabajo que deseas cotizar antes de enviar.",
    });
  }

  if (limpia.length > LONGITUD_MAXIMA_DESCRIPCION) {
    return fallo({
      codigo: "DESCRIPCION_INVALIDA",
      mensaje: `La descripción debe tener como máximo ${LONGITUD_MAXIMA_DESCRIPCION} caracteres.`,
    });
  }

  return exito(limpia);
}

export function validarCliente(cliente?: string): Result<string | undefined> {
  if (cliente === undefined) {
    return exito(undefined);
  }

  const limpio = cliente.trim();
  if (limpio.length === 0) {
    return exito(undefined);
  }

  if (limpio.length > LONGITUD_MAXIMA_CLIENTE) {
    return fallo({
      codigo: "DESCRIPCION_INVALIDA",
      mensaje: `El nombre del cliente no puede superar ${LONGITUD_MAXIMA_CLIENTE} caracteres.`,
    });
  }

  return exito(limpio);
}

export function formatearMedida(milimetros: number | null | undefined): string {
  if (milimetros === null || milimetros === undefined || milimetros <= 0) {
    return "Sin definir";
  }

  const metros = milimetros / 1000;
  return `${metros.toFixed(2)} m`;
}

export function milimetrosAMetrosTexto(milimetros: number | null | undefined): string {
  if (milimetros === null || milimetros === undefined || milimetros <= 0) {
    return "";
  }

  return (milimetros / 1000).toFixed(2);
}

export function metrosAMilimetros(metrosTexto: string): number | null {
  const limpio = metrosTexto.trim();
  if (limpio.length === 0) {
    return null;
  }

  const valor = Number(limpio);
  if (!Number.isFinite(valor) || valor <= 0) {
    return null;
  }

  const mm = Math.round(valor * 1000);
  return mm >= 1 ? mm : null;
}

export function formatearMxn(monto: number | null | undefined): string {
  if (monto === null || monto === undefined || !Number.isFinite(monto)) {
    return "Por definir";
  }

  return FORMATEADOR_MXN.format(monto);
}

export function formatearPorcentajeIva(tasa: number): string {
  return `${Math.round(tasa * 100)}%`;
}

export function formatearFechaAbsoluta(fechaIso: string): string {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return "";
  }

  return FORMATEADOR_FECHA_ABSOLUTA.format(fecha);
}

export function formatearFechaRelativa(fechaIso: string, ahora: Date = new Date()): string {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return "";
  }

  const diffSeg = Math.floor((ahora.getTime() - fecha.getTime()) / 1000);
  if (diffSeg < 60) {
    return "Hace un momento";
  }

  if (diffSeg < 3600) {
    const minutos = Math.floor(diffSeg / 60);
    return minutos === 1 ? "Hace 1 minuto" : `Hace ${minutos} minutos`;
  }

  if (diffSeg < 86400) {
    const horas = Math.floor(diffSeg / 3600);
    return horas === 1 ? "Hace 1 hora" : `Hace ${horas} horas`;
  }

  const dias = Math.floor(diffSeg / 86400);
  if (dias === 1) {
    return "Ayer";
  }

  if (dias < 30) {
    return `Hace ${dias} días`;
  }

  if (dias < 365) {
    const meses = Math.floor(dias / 30);
    return meses === 1 ? "Hace 1 mes" : `Hace ${meses} meses`;
  }

  return FORMATEADOR_FECHA_CORTA.format(fecha);
}

export function textoPendientes(partidasPendientes: number): string | null {
  if (partidasPendientes <= 0) {
    return null;
  }

  return `${partidasPendientes} por completar`;
}
