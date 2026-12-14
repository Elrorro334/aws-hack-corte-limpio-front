export type TipoPieza =
  | "ventana_corrediza"
  | "ventana_fija"
  | "puerta_abatible"
  | "cancel_bano"
  | "vitrina";

export type EstadoPartida = "completa" | "incompleta" | "sin_precio";

export interface PartidaEntrada {
  id?: string;
  tipoPieza: TipoPieza;
  anchoMm: number | null;
  altoMm: number | null;
  cantidad: number;
  lineaAluminio: string | null;
  acabado: string | null;
  vidrio: string | null;
  notas: string | null;
}

export interface Partida {
  id: string;
  tipoPieza: TipoPieza;
  anchoMm: number | null;
  altoMm: number | null;
  cantidad: number;
  lineaAluminio: string | null;
  acabado: string | null;
  vidrio: string | null;
  notas: string | null;
  estado: EstadoPartida;
  preguntas: string[];
  materialesFaltantes: string[];
  areaVidrioM2: number | null;
  metrosLinealesPerfil: number | null;
  importe: number | null;
}

export interface Totales {
  subtotal: number;
  ivaTasa: number;
  iva: number;
  total: number;
  moneda: "MXN";
}

export interface Cotizacion {
  id: string;
  estado: "borrador";
  cliente: string | null;
  descripcion: string;
  partidas: Partida[];
  totales: Totales;
  creadaEn: string;
  actualizadaEn: string | null;
  archivada?: boolean;
  archivadaEn?: string | null;
}

export interface ResumenCotizacion {
  id: string;
  cliente: string | null;
  descripcionCorta: string;
  estado: "borrador";
  archivada: boolean;
  numeroPartidas: number;
  partidasPendientes: number;
  total: number;
  moneda: "MXN";
  creadaEn: string;
  actualizadaEn: string | null;
}

export interface PaginaCotizaciones {
  cotizaciones: ResumenCotizacion[];
  siguienteCursor?: string;
}

export type EstadoFiltroCotizacion = "todas" | "completas" | "por_completar";

export type AtajoFecha = "este_mes" | "mes_pasado" | "ultimos_90_dias";

export interface FiltrosCotizaciones {
  q?: string;
  estado?: EstadoFiltroCotizacion;
  desde?: string;
  hasta?: string;
  archivadas?: boolean;
}

export interface ResultadoBusquedaCotizaciones {
  cotizaciones: ResumenCotizacion[];
  siguienteCursor?: string;
  revisionCompleta: boolean;
}

export interface ResumenMensualCotizaciones {
  periodo: string;
  cotizaciones: number;
  totalCotizado: number;
  moneda: "MXN";
}

export interface ResumenCotizacionesUsuario {
  activas: number;
  archivadas: number;
  porCompletar: number;
  completo: boolean;
  mes: ResumenMensualCotizaciones;
}

export interface MaterialCatalogo {
  clave: string;
  nombre: string;
  categoria: "vidrio" | "perfil" | "mano_obra";
  unidad: "m2" | "ml" | "pieza";
  precioUnitario: number;
  moneda: "MXN";
}

export const ETIQUETAS_TIPO_PIEZA: Record<TipoPieza, string> = {
  ventana_corrediza: "Ventana corrediza",
  ventana_fija: "Ventana fija",
  puerta_abatible: "Puerta abatible",
  cancel_bano: "Cancel de baño",
  vitrina: "Vitrina",
};

export const TIPOS_PIEZA: readonly TipoPieza[] = [
  "ventana_corrediza",
  "ventana_fija",
  "puerta_abatible",
  "cancel_bano",
  "vitrina",
];
