export type FormatoImagenPermitido = "image/jpeg" | "image/png" | "image/webp";

export const FORMATOS_IMAGEN_PERMITIDOS: readonly FormatoImagenPermitido[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const MAX_BYTES_IMAGEN = 1_572_864;
export const MAX_CONTENT_LENGTH_CARGA = 1_600_000;

export function esFormatoImagenPermitido(tipo: string): tipo is FormatoImagenPermitido {
  return tipo === "image/jpeg" || tipo === "image/png" || tipo === "image/webp";
}

export function firmaImagen(bytes: Uint8Array): FormatoImagenPermitido | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}
