import "server-only";
import { z } from "zod";

export const ULID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;
export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_CUERPO_MENSAJE_BYTES = 8 * 1024;
export const TIMEOUT_MENSAJE_MS = 29_000;
export const TIMEOUT_CARGA_S3_MS = 15_000;

const listaImagenesUnicas = z
  .array(z.string().regex(ULID_RE))
  .max(3)
  .refine((items) => new Set(items).size === items.length, "Las imágenes deben ser únicas.");

export const ESQUEMA_ENVIAR_MENSAJE = z
  .object({
    texto: z.string().max(2000).optional(),
    imagenes: listaImagenesUnicas.optional(),
  })
  .strict()
  .refine(
    (datos) =>
      (datos.texto !== undefined && datos.texto.trim().length > 0) ||
      (datos.imagenes !== undefined && datos.imagenes.length > 0),
    "Envía un texto o al menos una imagen.",
  );

export const ESQUEMA_BORRADOR_CON_IMAGENES = z
  .object({
    descripcion: z.string().max(2000),
    cliente: z.string().max(120).optional(),
    imagenes: listaImagenesUnicas.optional(),
  })
  .strict()
  .refine(
    (datos) =>
      datos.descripcion.trim().length > 0 ||
      (datos.imagenes !== undefined && datos.imagenes.length > 0),
    "Describe el trabajo o adjunta al menos una imagen.",
  );
