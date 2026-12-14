import { ZONA_HORARIA_MX } from "@/shared/core/fechas";
import { formatearMxn } from "@/shared/core/moneda";
import { exito, fallo, type PendienteCompartir, type Result } from "@/shared/core/result";
import type { CotizacionParaValidarCompartir } from "./modelos";

export const TOKEN_PUBLICO_RE = /^[A-Za-z0-9_-]{43}$/;
export const MAX_LONGITUD_MENSAJE = 1000;
export const MAX_LONGITUD_PLANTILLA = 600;

export const MARCADORES_PLANTILLA = [
  "{cliente}",
  "{folio}",
  "{taller}",
  "{total}",
  "{enlace}",
] as const;

const MARCADORES_PERMITIDOS = new Set<string>(MARCADORES_PLANTILLA);

export const PLANTILLA_DEFECTO =
  "Hola {cliente}, te comparto la cotización {folio} de {taller} por {total}. Puedes ver el detalle y descargar el PDF aquí:\n{enlace}";

const FORMATEADOR_FECHA_LARGA = new Intl.DateTimeFormat("es-MX", {
  timeZone: ZONA_HORARIA_MX,
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function esTokenPublicoValido(token: string): boolean {
  return TOKEN_PUBLICO_RE.test(token);
}

const ORIGEN_INTERNO = "https://interno.invalid";

function tieneCaracterControlOBarra(valor: string): boolean {
  for (const ch of valor) {
    const code = ch.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

export function sanitizarVolver(volver?: string | null): string | null {
  if (!volver || tieneCaracterControlOBarra(volver)) {
    return null;
  }
  const limpio = volver.trim();
  if (!limpio.startsWith("/cotizaciones/")) {
    return null;
  }
  const url = new URL(limpio, ORIGEN_INTERNO);
  if (url.origin !== ORIGEN_INTERNO || !url.pathname.startsWith("/cotizaciones/")) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function normalizarTelefono(texto: string): Result<string> {
  const digitos = texto.replaceAll(/\D/g, "");
  if (digitos.length === 10) {
    return exito(digitos);
  }
  if (digitos.length === 12 && digitos.startsWith("52")) {
    return exito(digitos.slice(2));
  }
  return fallo({
    codigo: "PARAMETROS_INVALIDOS",
    mensaje: "Escribe un número de WhatsApp válido de 10 dígitos (ej. 55 1234 5678).",
  });
}

export function validarPlantilla(plantilla: string): Result<string> {
  const limpia = plantilla.trim();
  if (limpia.length === 0 || limpia.length > MAX_LONGITUD_PLANTILLA) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: `La plantilla debe tener entre 1 y ${MAX_LONGITUD_PLANTILLA} caracteres.`,
    });
  }

  if (!limpia.includes("{enlace}")) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "La plantilla debe incluir el marcador {enlace}.",
    });
  }

  const encontrados = limpia.matchAll(/\{([a-zA-Z0-9_]+)\}/g);
  for (const coincidencia of encontrados) {
    const token = `{${coincidencia[1]}}`;
    if (!MARCADORES_PERMITIDOS.has(token)) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: `El marcador ${token} no está permitido.`,
      });
    }
  }

  return exito(limpia);
}

export interface DatosMensajeCompartir {
  readonly cliente: string;
  readonly folio: string;
  readonly taller: string;
  readonly total: number;
  readonly enlace: string;
}

export function armarMensaje(plantilla: string, datos: DatosMensajeCompartir): string {
  const totalTexto = formatearMxn(datos.total);
  return plantilla
    .replaceAll("{cliente}", () => datos.cliente)
    .replaceAll("{folio}", () => datos.folio)
    .replaceAll("{taller}", () => datos.taller)
    .replaceAll("{total}", () => totalTexto)
    .replaceAll("{enlace}", () => datos.enlace);
}

export function asegurarEnlace(
  mensaje: string,
  enlace: string,
): { readonly mensaje: string; readonly enlaceAgregado: boolean } {
  if (mensaje.includes(enlace)) {
    return { mensaje, enlaceAgregado: false };
  }
  const base = mensaje.trimEnd();
  return {
    mensaje: base.length > 0 ? `${base}\n${enlace}` : enlace,
    enlaceAgregado: true,
  };
}

export function urlWhatsapp(mensaje: string, telefono10?: string): string {
  const textoCodificado = encodeURIComponent(mensaje);
  if (telefono10) {
    return `https://wa.me/52${telefono10}?text=${textoCodificado}`;
  }
  return `https://wa.me/?text=${textoCodificado}`;
}

export function pendientesLocales(
  cotizacion: CotizacionParaValidarCompartir,
  tienePerfilTaller: boolean,
): PendienteCompartir[] {
  const pendientes: PendienteCompartir[] = [];

  if (!tienePerfilTaller) {
    pendientes.push({ tipo: "falta_perfil_taller" });
  }

  if (!cotizacion.cliente || cotizacion.cliente.trim().length === 0) {
    pendientes.push({ tipo: "falta_cliente" });
  }

  if (cotizacion.partidas.length === 0) {
    pendientes.push({ tipo: "sin_partidas" });
    return pendientes;
  }

  for (const partida of cotizacion.partidas) {
    if (partida.estado === "incompleta") {
      pendientes.push({ tipo: "partida_incompleta", partidaId: partida.id });
    }
  }

  for (const partida of cotizacion.partidas) {
    if (partida.estado === "sin_precio") {
      pendientes.push({ tipo: "partida_sin_precio", partidaId: partida.id });
    }
  }

  return pendientes;
}

export function textoVigencia(fechaIsoOFecha: string): string {
  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(fechaIsoOFecha);
  const fecha = new Date(soloFecha ? `${fechaIsoOFecha}T12:00:00Z` : fechaIsoOFecha);
  if (Number.isNaN(fecha.getTime())) {
    return fechaIsoOFecha;
  }
  return FORMATEADOR_FECHA_LARGA.format(fecha);
}
