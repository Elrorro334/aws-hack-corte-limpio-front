import "server-only";
import { obtenerConfigBackend } from "@/shared/infrastructure/config";

export const TOKEN_PUBLICO_SERVIDOR_RE = /^[A-Za-z0-9_-]{43}$/;
const TIMEOUT_PUBLICO_MS = 5_000;

export interface TallerPublicoDto {
  readonly nombre: string;
  readonly telefono?: string;
  readonly correo?: string;
  readonly ciudad?: string;
}

export interface PartidaPublicaDto {
  readonly numero: number;
  readonly concepto: string;
  readonly cantidad: number;
  readonly anchoMm: number;
  readonly altoMm: number;
  readonly medidas: string;
  readonly linea: string;
  readonly acabado: string;
  readonly vidrio: string;
  readonly areaVidrioM2: number;
  readonly metrosLinealesPerfil: number;
  readonly precioUnitario: number;
  readonly importe: number;
}

export interface TotalesPublicosDto {
  readonly subtotal: number;
  readonly ivaTasa: number;
  readonly iva: number;
  readonly total: number;
  readonly moneda: "MXN";
}

export interface CotizacionPublicaDto {
  readonly folio: string;
  readonly emitidaEn: string;
  readonly vigenteHasta: string;
  readonly taller: TallerPublicoDto;
  readonly cliente: string;
  readonly condiciones?: string;
  readonly partidas: PartidaPublicaDto[];
  readonly totales: TotalesPublicosDto;
}

export type ResultadoCotizacionPublica =
  | { readonly estado: "ok"; readonly cotizacion: CotizacionPublicaDto }
  | { readonly estado: "no_disponible" }
  | { readonly estado: "limite_excedido"; readonly reintentarEnSegundos: number }
  | { readonly estado: "error" };

export async function obtenerCotizacionPublica(
  token: string,
): Promise<ResultadoCotizacionPublica> {
  if (!TOKEN_PUBLICO_SERVIDOR_RE.test(token)) {
    return { estado: "no_disponible" };
  }

  const { apiBaseUrl } = obtenerConfigBackend();
  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), TIMEOUT_PUBLICO_MS);

  try {
    const respuesta = await fetch(
      `${apiBaseUrl}/v1/publico/cotizaciones/${encodeURIComponent(token)}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controlador.signal,
        cache: "no-store",
      },
    );

    if (respuesta.status === 404) {
      return { estado: "no_disponible" };
    }

    if (respuesta.status === 429) {
      const retryRaw = Number.parseInt(respuesta.headers.get("Retry-After") ?? "", 10);
      return {
        estado: "limite_excedido",
        reintentarEnSegundos: Number.isFinite(retryRaw) && retryRaw > 0 ? retryRaw : 60,
      };
    }

    if (!respuesta.ok) {
      return { estado: "error" };
    }

    const datos = (await respuesta.json()) as CotizacionPublicaDto;
    return { estado: "ok", cotizacion: datos };
  } catch {
    return { estado: "error" };
  } finally {
    clearTimeout(timer);
  }
}
