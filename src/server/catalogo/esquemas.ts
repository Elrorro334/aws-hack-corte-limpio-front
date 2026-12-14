import "server-only";
import { z } from "zod";

const NOMBRE_MATERIAL_RE = /^[\p{L}\p{N} .,/()"+×x-]+$/u;
const CLAVE_MATERIAL_RE = /^[a-z0-9_]{1,80}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function tieneHastaDosDecimales(valor: number): boolean {
  const texto = valor.toFixed(6).replace(/0+$/, "");
  const punto = texto.indexOf(".");
  return texto.length - punto - 1 <= 2;
}

const ESQUEMA_PRECIO = z
  .number()
  .finite()
  .min(0.01)
  .max(999_999.99)
  .refine(tieneHastaDosDecimales);

const ESQUEMA_PORCENTAJE = z
  .number()
  .finite()
  .min(-50)
  .max(100)
  .refine((v) => v !== 0)
  .refine(tieneHastaDosDecimales);

const ESQUEMA_NOMBRE = z
  .string()
  .min(2)
  .max(60)
  .refine((v) => {
    const limpio = v.trim();
    return limpio.length >= 2 && NOMBRE_MATERIAL_RE.test(limpio);
  });

const ESQUEMA_LINEA_O_ACABADO = z
  .string()
  .min(1)
  .max(40)
  .refine((v) => {
    const limpio = v.trim();
    return limpio.length >= 1 && NOMBRE_MATERIAL_RE.test(limpio);
  });

export const ESQUEMA_CATEGORIA_CATALOGO = z.enum(["vidrio", "perfil", "mano_obra"]);
export const ESQUEMA_CLAVE_MATERIAL = z.string().regex(CLAVE_MATERIAL_RE);

export const ESQUEMA_CREAR_MATERIAL = z
  .object({
    categoria: ESQUEMA_CATEGORIA_CATALOGO,
    nombre: ESQUEMA_NOMBRE.optional(),
    linea: ESQUEMA_LINEA_O_ACABADO.optional(),
    acabado: ESQUEMA_LINEA_O_ACABADO.optional(),
    precioUnitario: ESQUEMA_PRECIO,
  })
  .strict();

export const ESQUEMA_ACTUALIZAR_MATERIAL = z
  .object({
    precioUnitario: ESQUEMA_PRECIO.optional(),
    activo: z.boolean().optional(),
    nombre: ESQUEMA_NOMBRE.optional(),
    linea: ESQUEMA_LINEA_O_ACABADO.optional(),
    acabado: ESQUEMA_LINEA_O_ACABADO.optional(),
  })
  .strict()
  .refine((datos) => Object.values(datos).some((valor) => valor !== undefined));

export const ESQUEMA_AJUSTE_MASIVO = z
  .object({
    categoria: ESQUEMA_CATEGORIA_CATALOGO,
    porcentaje: ESQUEMA_PORCENTAJE,
  })
  .strict();

export function esUuidValido(valor: string | null): valor is string {
  return valor !== null && UUID_RE.test(valor.trim());
}

export function validarCrearMaterial(cuerpo: unknown):
  | { ok: true; datos: z.infer<typeof ESQUEMA_CREAR_MATERIAL> }
  | { ok: false; codigo: "PARAMETROS_INVALIDOS" | "CATEGORIA_NO_PERMITIDA"; mensaje: string } {
  const res = ESQUEMA_CREAR_MATERIAL.safeParse(cuerpo);
  if (!res.success) {
    return {
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los datos del material no son válidos.",
    };
  }

  const datos = res.data;
  if (datos.categoria === "mano_obra") {
    return {
      ok: false,
      codigo: "CATEGORIA_NO_PERMITIDA",
      mensaje: "No es posible crear materiales en la categoría de mano de obra.",
    };
  }

  if (datos.categoria === "vidrio") {
    if (!datos.nombre || datos.linea !== undefined || datos.acabado !== undefined) {
      return {
        ok: false,
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Para crear un vidrio se requiere nombre y precio unitario.",
      };
    }
    return { ok: true, datos };
  }

  if (!datos.linea || !datos.acabado || datos.nombre !== undefined) {
    return {
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Para crear un perfil se requieren línea, acabado y precio unitario.",
    };
  }

  return { ok: true, datos };
}
