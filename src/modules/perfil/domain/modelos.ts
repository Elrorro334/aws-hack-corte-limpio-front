export interface PerfilTaller {
  readonly nombreTaller: string;
  readonly telefono?: string;
  readonly correo?: string;
  readonly ciudad?: string;
  readonly vigenciaDias: number;
  readonly condiciones?: string;
  readonly plantillaMensaje: string;
  readonly actualizadoEn: string;
}

export interface PerfilTallerEntrada {
  readonly nombreTaller: string;
  readonly telefono?: string;
  readonly correo?: string;
  readonly ciudad?: string;
  readonly vigenciaDias?: number;
  readonly condiciones?: string;
  readonly plantillaMensaje?: string;
}
