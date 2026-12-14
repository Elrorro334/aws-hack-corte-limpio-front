export type CategoriaCatalogo = "vidrio" | "perfil" | "mano_obra";
export type UnidadCatalogo = "m2" | "ml" | "pieza";
export type OrigenMaterial = "base" | "ajustado" | "propio";

export interface MaterialPersonal {
  readonly clave: string;
  readonly nombre: string;
  readonly categoria: CategoriaCatalogo;
  readonly unidad: UnidadCatalogo;
  readonly precioUnitario: number;
  readonly moneda: "MXN";
  readonly origen: OrigenMaterial;
  readonly activo: boolean;
  readonly precioBase?: number;
  readonly linea?: string;
  readonly acabado?: string;
  readonly actualizadoEn?: string;
}

export interface LimitesCatalogo {
  readonly propios: number;
  readonly maximoPropios: number;
}

export interface CatalogoPersonal {
  readonly materiales: MaterialPersonal[];
  readonly limites: LimitesCatalogo;
}

export interface AcabadoEnLinea {
  readonly material: MaterialPersonal;
  readonly nombreAcabado: string;
}

export interface GrupoLinea {
  readonly claveLinea: string;
  readonly nombreLinea: string;
  readonly esPropia: boolean;
  readonly renombrable: boolean;
  readonly acabados: AcabadoEnLinea[];
}

export interface CrearVidrioEntrada {
  readonly nombre: string;
  readonly precioUnitario: number;
}

export interface CrearPerfilEntrada {
  readonly linea: string;
  readonly acabado: string;
  readonly precioUnitario: number;
}

export interface ActualizarMaterialEntrada {
  readonly precioUnitario?: number;
  readonly activo?: boolean;
  readonly nombre?: string;
  readonly linea?: string;
  readonly acabado?: string;
}

export interface AjusteMasivoEntrada {
  readonly categoria: CategoriaCatalogo;
  readonly porcentaje: number;
  readonly idempotencyKey: string;
}

export interface AjusteMasivoResultado {
  readonly categoria: CategoriaCatalogo;
  readonly porcentaje: number;
  readonly actualizados: number;
}

export interface ResultadoAcabadoCreado {
  readonly acabado: string;
  readonly precioTexto: string;
  readonly ok: boolean;
  readonly material?: MaterialPersonal;
  readonly mensajeError?: string;
}
