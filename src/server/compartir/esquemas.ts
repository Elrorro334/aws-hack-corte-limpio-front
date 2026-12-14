import "server-only";
import { z } from "zod";

export const ULID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;
export const MAX_CUERPO_PERFIL_BYTES = 4096;
export const MAX_CUERPO_CLIENTE_BYTES = 1024;
export const MAX_CUERPO_COMPARTIDO_BYTES = 1024;

const MARCADORES_PERMITIDOS = new Set([
  "{cliente}",
  "{folio}",
  "{taller}",
  "{total}",
  "{enlace}",
]);

function esPlantillaValida(texto: string): boolean {
  if (!texto.includes("{enlace}")) {
    return false;
  }
  for (const coincidencia of texto.matchAll(/\{([a-zA-Z0-9_]+)\}/g)) {
    if (!MARCADORES_PERMITIDOS.has(`{${coincidencia[1]}}`)) {
      return false;
    }
  }
  return true;
}

export const ESQUEMA_PERFIL_ENTRADA = z
  .object({
    nombreTaller: z.string().trim().min(2).max(80),
    telefono: z
      .string()
      .regex(/^[0-9]{10}$/)
      .optional(),
    correo: z.string().trim().max(120).email().optional(),
    ciudad: z.string().trim().max(60).optional(),
    vigenciaDias: z.number().int().min(1).max(90).optional(),
    condiciones: z.string().trim().max(600).optional(),
    plantillaMensaje: z
      .string()
      .trim()
      .min(1)
      .max(600)
      .refine(esPlantillaValida, "La plantilla debe incluir {enlace} y solo marcadores válidos.")
      .optional(),
  })
  .strict();

export const ESQUEMA_CAMBIAR_CLIENTE = z
  .object({
    cliente: z.string().trim().min(1).max(120),
  })
  .strict();

export const ESQUEMA_COMPARTIR = z
  .object({
    vigenciaDias: z.number().int().min(1).max(90).optional(),
    nuevoEnlace: z.boolean().optional(),
  })
  .strict();
