import { exito, fallo, type Result } from "@/shared/core/result";
import type { PreparadorImagen } from "../application/puertos";
import { LIMITES_IMAGEN, dimensionesObjetivo } from "../domain/reglas";

const MENSAJE_ERROR_IMAGEN =
  "No pudimos usar esta imagen. Prueba con otra foto o una captura de pantalla";

const FONDO_BLANCO_RGB = "rgb(255, 255, 255)";

async function exportarCanvasJpeg(
  bitmap: ImageBitmap,
  ancho: number,
  alto: number,
  calidad: number,
): Promise<Blob | null> {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(ancho, alto);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }
    ctx.fillStyle = FONDO_BLANCO_RGB;
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(bitmap, 0, 0, ancho, alto);
    return canvas.convertToBlob({ type: "image/jpeg", quality: calidad });
  }

  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  ctx.fillStyle = FONDO_BLANCO_RGB;
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", calidad);
  });
}

export class PreparadorImagenCanvas implements PreparadorImagen {
  async preparar(archivo: File): Promise<Result<Blob>> {
    if (typeof createImageBitmap !== "function") {
      return fallo({ codigo: "IMAGEN_INVALIDA", mensaje: MENSAJE_ERROR_IMAGEN });
    }

    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" });
      const { ancho, alto } = dimensionesObjetivo(bitmap.width, bitmap.height);
      if (ancho <= 0 || alto <= 0) {
        return fallo({ codigo: "IMAGEN_INVALIDA", mensaje: MENSAJE_ERROR_IMAGEN });
      }

      for (const calidad of LIMITES_IMAGEN.calidadesJpeg) {
        const blob = await exportarCanvasJpeg(bitmap, ancho, alto, calidad);
        if (blob && blob.size > 0 && blob.size <= LIMITES_IMAGEN.maxBytes) {
          return exito(blob);
        }
      }

      return fallo({ codigo: "IMAGEN_INVALIDA", mensaje: MENSAJE_ERROR_IMAGEN });
    } catch {
      return fallo({ codigo: "IMAGEN_INVALIDA", mensaje: MENSAJE_ERROR_IMAGEN });
    } finally {
      bitmap?.close();
    }
  }
}
