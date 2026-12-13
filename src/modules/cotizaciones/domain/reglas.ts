import { exito, fallo, type Result } from "@/shared/core/result";

export const LONGITUD_MAXIMA_DESCRIPCION = 2000;
export const LONGITUD_MAXIMA_CLIENTE = 120;

const FORMATEADOR_MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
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
