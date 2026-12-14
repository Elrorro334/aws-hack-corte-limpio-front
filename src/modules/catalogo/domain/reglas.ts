import { exito, fallo, type Result } from "@/shared/core/result";
import type { AcabadoEnLinea, GrupoLinea, MaterialPersonal } from "./modelos";

export const MAX_MATERIALES_PROPIOS = 200;
export const PRECIO_MINIMO = 0.01;
export const PRECIO_MAXIMO = 999_999.99;
export const PORCENTAJE_MINIMO = -50;
export const PORCENTAJE_MAXIMO = 100;
export const MAX_ACABADOS_POR_LINEA = 10;

export const NOMBRE_MATERIAL_RE = /^[\p{L}\p{N} .,/()"+×x-]+$/u;
export const CLAVE_MATERIAL_RE = /^[a-z0-9_]{1,80}$/;

const SOLO_DIGITOS_RE = /^\d+$/;
const UN_A_TRES_DIGITOS_RE = /^\d{1,3}$/;
const TRES_DIGITOS_RE = /^\d{3}$/;
const UNO_O_DOS_DIGITOS_RE = /^\d{1,2}$/;

function esMilesConPunto(texto: string): boolean {
  const partesPunto = texto.split(".");
  if (partesPunto.length > 2) {
    return false;
  }
  if (partesPunto.length === 2 && !UNO_O_DOS_DIGITOS_RE.test(partesPunto[1])) {
    return false;
  }
  const grupos = partesPunto[0].split(",");
  if (grupos.length < 2 || !UN_A_TRES_DIGITOS_RE.test(grupos[0])) {
    return false;
  }
  return grupos.slice(1).every((g) => TRES_DIGITOS_RE.test(g));
}

function esSoloComaDecimal(texto: string): boolean {
  const partes = texto.split(",");
  return (
    partes.length === 2 &&
    SOLO_DIGITOS_RE.test(partes[0]) &&
    UNO_O_DOS_DIGITOS_RE.test(partes[1])
  );
}

function esDecimalConPunto(texto: string, permitirNegativo = false): boolean {
  const sinSigno = permitirNegativo && texto.startsWith("-") ? texto.slice(1) : texto;
  const partes = sinSigno.split(".");
  if (partes.length > 2 || !SOLO_DIGITOS_RE.test(partes[0])) {
    return false;
  }
  return partes.length === 1 || UNO_O_DOS_DIGITOS_RE.test(partes[1]);
}

function errorParametros(mensaje: string): Result<never> {
  return fallo({ codigo: "PARAMETROS_INVALIDOS", mensaje });
}

export function interpretarPrecio(texto: string): Result<number> {
  const sinSimbolo = texto.trim().replace(/^\$\s*/, "").trim();
  if (sinSimbolo.length === 0) {
    return errorParametros("Escribe un precio entre 0.01 y 999,999.99.");
  }

  let normalizado: string | null = null;
  const tieneComa = sinSimbolo.includes(",");
  const tienePunto = sinSimbolo.includes(".");

  if (tieneComa && tienePunto) {
    if (esMilesConPunto(sinSimbolo)) {
      normalizado = sinSimbolo.replaceAll(",", "");
    }
  } else if (tieneComa) {
    if (esSoloComaDecimal(sinSimbolo)) {
      normalizado = sinSimbolo.replace(",", ".");
    }
  } else if (esDecimalConPunto(sinSimbolo)) {
    normalizado = sinSimbolo;
  }

  if (normalizado === null) {
    return errorParametros("Escribe un precio válido de hasta 2 decimales (ej. 1250.50).");
  }

  const numero = Number(normalizado);
  if (!Number.isFinite(numero) || numero < PRECIO_MINIMO || numero > PRECIO_MAXIMO) {
    return errorParametros("El precio debe estar entre 0.01 y 999,999.99.");
  }

  return exito(numero);
}

export function validarPorcentaje(entrada: string | number): Result<number> {
  const textoCrudo = typeof entrada === "number" ? String(entrada) : entrada;
  const limpio = textoCrudo
    .trim()
    .replace(/%$/, "")
    .trim()
    .replace(/^\+/, "")
    .replace(",", ".");

  if (!esDecimalConPunto(limpio, true)) {
    return errorParametros("Escribe un porcentaje entre -50 y +100 (hasta 2 decimales).");
  }

  const valor = Number(limpio);
  if (!Number.isFinite(valor) || valor === 0 || valor < PORCENTAJE_MINIMO || valor > PORCENTAJE_MAXIMO) {
    return errorParametros("El porcentaje debe estar entre -50 % y +100 % y ser distinto de 0.");
  }

  return exito(valor);
}

export function validarNombreMaterial(
  valor: string,
  min: number,
  max: number,
  etiqueta: string,
): Result<string> {
  const limpio = valor.trim();
  if (limpio.length < min || limpio.length > max) {
    return errorParametros(`El campo ${etiqueta} debe tener entre ${min} y ${max} caracteres.`);
  }
  if (!NOMBRE_MATERIAL_RE.test(limpio)) {
    return errorParametros(`El campo ${etiqueta} contiene caracteres no permitidos.`);
  }
  return exito(limpio);
}

function capitalizarPalabra(texto: string): string {
  if (texto.length === 0) {
    return "";
  }
  return texto[0].toUpperCase() + texto.slice(1);
}

function formatearClaveLegible(clave: string): string {
  return clave
    .split("_")
    .filter((parte) => parte.length > 0)
    .map((parte, indice) => {
      if (parte === "linea") {
        return indice === 0 ? "Línea" : "línea";
      }
      return indice === 0 ? capitalizarPalabra(parte) : parte;
    })
    .join(" ");
}

function extraerLineaYAcabadoBase(material: MaterialPersonal): {
  claveLinea: string;
  nombreLinea: string;
  nombreAcabado: string;
} {
  const ultimoGuion = material.clave.lastIndexOf("_");
  if (ultimoGuion > 0 && ultimoGuion < material.clave.length - 1) {
    const prefijo = material.clave.slice(0, ultimoGuion);
    const sufijo = material.clave.slice(ultimoGuion + 1);
    return {
      claveLinea: prefijo,
      nombreLinea: formatearClaveLegible(prefijo),
      nombreAcabado: capitalizarPalabra(sufijo),
    };
  }
  return {
    claveLinea: material.clave,
    nombreLinea: material.nombre,
    nombreAcabado: material.nombre,
  };
}

export function agruparPorLinea(materiales: readonly MaterialPersonal[]): GrupoLinea[] {
  const mapa = new Map<
    string,
    { claveLinea: string; nombreLinea: string; esPropia: boolean; acabados: AcabadoEnLinea[] }
  >();

  for (const material of materiales) {
    if (material.categoria !== "perfil") {
      continue;
    }

    const tieneLineaExplicita = Boolean(material.linea && material.linea.trim().length > 0);
    const datos = tieneLineaExplicita
      ? {
          claveLinea: `propia:${material.linea!.trim().toLowerCase()}`,
          nombreLinea: material.linea!.trim(),
          nombreAcabado: material.acabado?.trim() || material.nombre,
        }
      : extraerLineaYAcabadoBase(material);

    const existente = mapa.get(datos.claveLinea);
    if (existente) {
      existente.acabados.push({ material, nombreAcabado: datos.nombreAcabado });
      if (material.origen === "propio") {
        existente.esPropia = true;
      }
    } else {
      mapa.set(datos.claveLinea, {
        claveLinea: datos.claveLinea,
        nombreLinea: datos.nombreLinea,
        esPropia: material.origen === "propio",
        acabados: [{ material, nombreAcabado: datos.nombreAcabado }],
      });
    }
  }

  return [...mapa.values()]
    .map((grupo) => ({
      ...grupo,
      acabados: [...grupo.acabados].sort((a, b) =>
        a.nombreAcabado.localeCompare(b.nombreAcabado, "es"),
      ),
    }))
    .sort((a, b) => a.nombreLinea.localeCompare(b.nombreLinea, "es"));
}
