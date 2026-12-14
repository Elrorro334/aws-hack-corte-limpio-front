export type CodigoError =
  | "DESCRIPCION_INVALIDA"
  | "PARTIDAS_INVALIDAS"
  | "PARAMETROS_INVALIDOS"
  | "CATEGORIA_NO_PERMITIDA"
  | "MATERIAL_DUPLICADO"
  | "LIMITE_MATERIALES"
  | "MATERIAL_NO_ENCONTRADO"
  | "CATALOGO_NO_DISPONIBLE"
  | "COTIZACION_NO_ENCONTRADA"
  | "COTIZACION_NO_EDITABLE"
  | "COPILOTO_NO_DISPONIBLE"
  | "CONTENIDO_NO_PERMITIDO"
  | "NO_AUTENTICADO"
  | "LIMITE_EXCEDIDO"
  | "IDEMPOTENCIA_EN_CONFLICTO"
  | "ERROR_INTERNO"
  | "TIEMPO_AGOTADO"
  | "RED_NO_DISPONIBLE"
  | "SOLICITUD_CANCELADA";

export interface ErrorAplicacion {
  readonly codigo: CodigoError;
  readonly mensaje: string;
  readonly solicitudId?: string;
  readonly reintentarEnSegundos?: number;
}

export type Result<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly error: ErrorAplicacion };

export function exito<T>(valor: T): Result<T> {
  return { ok: true, valor };
}

export function fallo<T = never>(error: ErrorAplicacion): Result<T> {
  return { ok: false, error };
}
