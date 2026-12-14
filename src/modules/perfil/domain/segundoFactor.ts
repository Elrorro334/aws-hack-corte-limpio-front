export interface EstadoSegundoFactor {
  readonly disponible: boolean;
  readonly activo: boolean;
}

export interface AltaSegundoFactor {
  readonly secreto: string;
  readonly enlace: string;
}
