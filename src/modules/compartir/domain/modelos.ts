import type { PendienteCompartir } from "@/shared/core/result";

export type { PendienteCompartir };

export interface CompartidoCotizacion {
  readonly token: string;
  readonly ruta: string;
  readonly creadoEn: string;
  readonly instantaneaEn: string;
  readonly expiraEn: string;
  readonly vistas: number;
  readonly ultimaVistaEn?: string | null;
  readonly desactualizado: boolean;
  readonly plantillaMensaje: string;
  readonly folio?: string;
  readonly total?: number;
  readonly moneda?: "MXN";
}

export interface TallerPublico {
  readonly nombre: string;
  readonly telefono?: string;
  readonly correo?: string;
  readonly ciudad?: string;
}

export interface PartidaPublica {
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

export interface TotalesPublicos {
  readonly subtotal: number;
  readonly ivaTasa: number;
  readonly iva: number;
  readonly total: number;
  readonly moneda: "MXN";
}

export interface CotizacionPublica {
  readonly folio: string;
  readonly emitidaEn: string;
  readonly vigenteHasta: string;
  readonly taller: TallerPublico;
  readonly cliente: string;
  readonly condiciones?: string;
  readonly partidas: PartidaPublica[];
  readonly totales: TotalesPublicos;
}

export interface CotizacionParaValidarCompartir {
  readonly cliente: string | null;
  readonly partidas: ReadonlyArray<{
    readonly id: string;
    readonly estado: "completa" | "incompleta" | "sin_precio";
  }>;
}
