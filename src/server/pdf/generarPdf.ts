import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import type { CotizacionPublicaDto } from "../publico/obtenerCotizacionPublica";
import { DocumentoCotizacion } from "./DocumentoCotizacion";
import { registrarFuentesPdf } from "./fuentes";

let logoCache: Buffer | null | undefined;

function cargarLogoCorteLimpio(): Buffer | undefined {
  if (logoCache !== undefined) {
    return logoCache ?? undefined;
  }
  try {
    const rutaLogo = path.join(process.cwd(), "public", "logo-corte-limpio.png");
    logoCache = readFileSync(rutaLogo);
    return logoCache;
  } catch {
    logoCache = null;
    return undefined;
  }
}

export async function generarPdfCotizacion(cotizacion: CotizacionPublicaDto): Promise<Buffer> {
  registrarFuentesPdf();
  const logoBuffer = cargarLogoCorteLimpio();
  return renderToBuffer(DocumentoCotizacion({ cotizacion, logoBuffer }));
}
