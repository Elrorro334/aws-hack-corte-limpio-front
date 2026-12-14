import {
  MAX_BYTES_IMAGEN,
  esFormatoImagenPermitido,
  firmaImagen,
} from "@/shared/core/firmaImagen";
import type { CambiosTurno } from "./modelos";

export { esFormatoImagenPermitido, firmaImagen };

export const LIMITES_IMAGEN = {
  maxPorMensaje: 3,
  maxLadoPx: 1568,
  maxBytes: MAX_BYTES_IMAGEN,
  calidadesJpeg: [0.85, 0.7, 0.55] as const,
} as const;

export const MAX_LONGITUD_MENSAJE_CONV = 2000;
export const UMBRAL_CONTADOR_MENSAJE = 1800;
export const MAX_TURNOS_CONVERSACION = 30;
export const CLAVE_AVISO_DICTADO = "cl.avisoDictado";

export function dimensionesObjetivo(
  ancho: number,
  alto: number,
): { readonly ancho: number; readonly alto: number } {
  if (ancho <= 0 || alto <= 0) {
    return { ancho: 0, alto: 0 };
  }
  const mayor = Math.max(ancho, alto);
  if (mayor <= LIMITES_IMAGEN.maxLadoPx) {
    return { ancho, alto };
  }
  const escala = LIMITES_IMAGEN.maxLadoPx / mayor;
  return {
    ancho: Math.round(ancho * escala),
    alto: Math.round(alto * escala),
  };
}

export function textoChips(
  cambios: CambiosTurno,
  idsPartidasDespues: ReadonlyArray<string>,
): string[] {
  const chips: string[] = [];

  for (const id of cambios.agregadas) {
    const idx = idsPartidasDespues.indexOf(id);
    chips.push(idx >= 0 ? `Agregó la partida ${idx + 1}` : "Agregó una partida");
  }

  for (const id of cambios.actualizadas) {
    const idx = idsPartidasDespues.indexOf(id);
    chips.push(idx >= 0 ? `Cambió la partida ${idx + 1}` : "Cambió una partida");
  }

  for (let i = 0; i < cambios.eliminadas.length; i += 1) {
    chips.push("Quitó una partida");
  }

  return chips;
}

export function mensajeErrorDictado(codigo: string): string {
  if (codigo === "not-allowed" || codigo === "service-not-allowed") {
    return "Permite el uso del micrófono para dictar";
  }
  if (codigo === "no-speech") {
    return "No escuchamos nada. Intenta de nuevo";
  }
  if (codigo === "network") {
    return "El dictado necesita conexión a internet";
  }
  if (codigo === "audio-capture") {
    return "No encontramos un micrófono";
  }
  return "No se pudo dictar. Escribe tu mensaje";
}

export function fasesProgreso(segundos: number, conImagenes: boolean): string {
  if (segundos >= 8) {
    return "Actualizando partidas…";
  }
  if (segundos >= 3 && conImagenes) {
    return "Revisando las imágenes…";
  }
  return "Leyendo tu mensaje…";
}

export function insertarTextoEnCursor(
  actual: string,
  insercion: string,
  inicioCursor: number,
  finCursor: number,
): { readonly texto: string; readonly nuevaPosicion: number } {
  const limpio = insercion.trim();
  if (limpio.length === 0) {
    return { texto: actual, nuevaPosicion: inicioCursor };
  }
  const antes = actual.slice(0, inicioCursor);
  const despues = actual.slice(finCursor);
  const necesitaEspacioAntes = antes.length > 0 && !/\s$/.test(antes);
  const necesitaEspacioDespues = despues.length > 0 && !/^\s/.test(despues);
  const prefijo = necesitaEspacioAntes ? " " : "";
  const sufijo = necesitaEspacioDespues ? " " : "";
  const bloque = `${prefijo}${limpio}${sufijo}`;
  return {
    texto: `${antes}${bloque}${despues}`,
    nuevaPosicion: antes.length + bloque.length,
  };
}
