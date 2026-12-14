import { exito, fallo, type Result } from "@/shared/core/result";
import type { PerfilTallerEntrada } from "./modelos";

export const VIGENCIA_DIAS_DEFECTO = 15;
export const MAX_NOMBRE_TALLER = 80;
export const MIN_NOMBRE_TALLER = 2;
export const MAX_CORREO = 120;
export const MAX_CIUDAD = 60;
export const MAX_CONDICIONES = 600;
export const MAX_PLANTILLA = 600;

export const MARCADORES_PERFIL = [
  "{cliente}",
  "{folio}",
  "{taller}",
  "{total}",
  "{enlace}",
] as const;

const MARCADORES_SET = new Set<string>(MARCADORES_PERFIL);

export const PLANTILLA_MENSAJE_DEFECTO =
  "Hola {cliente}, te comparto la cotización {folio} de {taller} por {total}. Puedes ver el detalle y descargar el PDF aquí: {enlace}";

const ORIGEN_INTERNO = "https://interno.invalid";
const CORREO_SIMPLE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function esCaracterDeControlDelBack(codigo: number): boolean {
  return (
    codigo <= 0x1f ||
    (codigo >= 0x7f && codigo <= 0x9f) ||
    codigo === 0x2028 ||
    codigo === 0x2029 ||
    codigo === 0x200e ||
    codigo === 0x200f ||
    (codigo >= 0x202a && codigo <= 0x202e) ||
    (codigo >= 0x2066 && codigo <= 0x2069)
  );
}

export function tieneCaracterDeControlTexto(valor: string): boolean {
  for (let i = 0; i < valor.length; i += 1) {
    if (esCaracterDeControlDelBack(valor.charCodeAt(i))) {
      return true;
    }
  }
  return false;
}

function tieneCaracterInvalido(valor: string): boolean {
  for (const ch of valor) {
    const code = ch.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

export function sanitizarVolverCotizacion(volver?: string | null): string | null {
  if (!volver || tieneCaracterInvalido(volver)) {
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

export function agregarParametroCompartir(rutaInterna: string): string {
  const url = new URL(rutaInterna, ORIGEN_INTERNO);
  url.searchParams.set("compartir", "1");
  return `${url.pathname}${url.search}${url.hash}`;
}

export function normalizarTelefonoTaller(texto: string): Result<string> {
  const digitos = texto.replaceAll(/\D/g, "");
  if (digitos.length === 10) {
    return exito(digitos);
  }
  if (digitos.length === 12 && digitos.startsWith("52")) {
    return exito(digitos.slice(2));
  }
  return fallo({
    codigo: "PARAMETROS_INVALIDOS",
    mensaje: "Escribe un teléfono válido de 10 dígitos (ej. 55 1234 5678).",
  });
}

export function validarPlantillaPerfil(plantilla: string): Result<string> {
  const limpia = plantilla.trim();
  if (limpia.length === 0 || limpia.length > MAX_PLANTILLA) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: `El mensaje para WhatsApp debe tener entre 1 y ${MAX_PLANTILLA} caracteres.`,
    });
  }
  if (tieneCaracterDeControlTexto(limpia)) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El mensaje para WhatsApp no puede tener saltos de línea ni caracteres de control.",
    });
  }
  if (!limpia.includes("{enlace}")) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El mensaje para WhatsApp debe incluir el marcador {enlace}.",
    });
  }
  for (const match of limpia.matchAll(/\{([a-zA-Z0-9_]+)\}/g)) {
    const marcador = `{${match[1]}}`;
    if (!MARCADORES_SET.has(marcador)) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: `El marcador ${marcador} no está permitido.`,
      });
    }
  }
  return exito(limpia);
}

export function construirVistaPreviaPlantilla(plantilla: string, nombreTaller?: string): string {
  const taller = nombreTaller?.trim() || "Aluminios del Centro";
  return plantilla
    .replaceAll("{cliente}", () => "Sra. María López")
    .replaceAll("{folio}", () => "CL-01ABCDEF")
    .replaceAll("{taller}", () => taller)
    .replaceAll("{total}", () => "$4,850.00")
    .replaceAll("{enlace}", () => "https://cortelimpio.mx/c/ejemplo-cotizacion");
}

export function validarPerfilEntrada(entrada: PerfilTallerEntrada): Result<PerfilTallerEntrada> {
  const nombreTaller = entrada.nombreTaller.trim();
  if (nombreTaller.length < MIN_NOMBRE_TALLER || nombreTaller.length > MAX_NOMBRE_TALLER) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: `El nombre del taller debe tener entre ${MIN_NOMBRE_TALLER} y ${MAX_NOMBRE_TALLER} caracteres.`,
    });
  }

  if (tieneCaracterDeControlTexto(nombreTaller)) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El nombre del taller no puede tener caracteres de control.",
    });
  }

  let telefono: string | undefined;
  const telCrudo = entrada.telefono?.trim() ?? "";
  if (telCrudo.length > 0) {
    const resTel = normalizarTelefonoTaller(telCrudo);
    if (!resTel.ok) {
      return resTel;
    }
    telefono = resTel.valor;
  }

  let correo: string | undefined;
  const correoCrudo = entrada.correo?.trim() ?? "";
  if (correoCrudo.length > 0) {
    if (correoCrudo.length > MAX_CORREO || !CORREO_SIMPLE_RE.test(correoCrudo)) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Escribe un correo electrónico válido.",
      });
    }
    correo = correoCrudo;
  }

  let ciudad: string | undefined;
  const ciudadCruda = entrada.ciudad?.trim() ?? "";
  if (ciudadCruda.length > 0) {
    if (ciudadCruda.length > MAX_CIUDAD) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: `La ciudad no puede exceder ${MAX_CIUDAD} caracteres.`,
      });
    }
    if (tieneCaracterDeControlTexto(ciudadCruda)) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La ciudad no puede tener caracteres de control.",
      });
    }
    ciudad = ciudadCruda;
  }

  const vigenciaDias = entrada.vigenciaDias ?? VIGENCIA_DIAS_DEFECTO;
  if (!Number.isInteger(vigenciaDias) || vigenciaDias < 1 || vigenciaDias > 90) {
    return fallo({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "La vigencia debe ser un número entero entre 1 y 90 días.",
    });
  }

  let condiciones: string | undefined;
  const condicionesCrudas = entrada.condiciones?.trim() ?? "";
  if (condicionesCrudas.length > 0) {
    if (condicionesCrudas.length > MAX_CONDICIONES) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: `Las condiciones comerciales no pueden exceder ${MAX_CONDICIONES} caracteres.`,
      });
    }
    if (tieneCaracterDeControlTexto(condicionesCrudas)) {
      return fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje:
          "Las condiciones comerciales no pueden tener saltos de línea ni caracteres de control.",
      });
    }
    condiciones = condicionesCrudas;
  }

  let plantillaMensaje: string | undefined;
  if (entrada.plantillaMensaje !== undefined) {
    const resPlantilla = validarPlantillaPerfil(entrada.plantillaMensaje);
    if (!resPlantilla.ok) {
      return resPlantilla;
    }
    plantillaMensaje = resPlantilla.valor;
  }

  return exito({
    nombreTaller,
    ...(telefono !== undefined ? { telefono } : {}),
    ...(correo !== undefined ? { correo } : {}),
    ...(ciudad !== undefined ? { ciudad } : {}),
    vigenciaDias,
    ...(condiciones !== undefined ? { condiciones } : {}),
    ...(plantillaMensaje !== undefined ? { plantillaMensaje } : {}),
  });
}
