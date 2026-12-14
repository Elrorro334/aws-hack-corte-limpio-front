export type TipoPendienteCompartir =
  | "falta_perfil_taller"
  | "falta_cliente"
  | "sin_partidas"
  | "partida_incompleta"
  | "partida_sin_precio";

export interface PendienteCompartir {
  readonly tipo: TipoPendienteCompartir;
  readonly partidaId?: string;
}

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
  | "PERFIL_NO_ENCONTRADO"
  | "ENLACE_NO_ENCONTRADO"
  | "ENLACE_NO_DISPONIBLE"
  | "COTIZACION_INCOMPLETA"
  | "COTIZACION_ARCHIVADA"
  | "COTIZACION_EN_CONFLICTO"
  | "COTIZACION_DEMASIADO_GRANDE"
  | "IMAGEN_INVALIDA"
  | "CONVERSACION_LLENA"
  | "REAUTENTICACION_REQUERIDA"
  | "CODIGO_INCORRECTO"
  | "ERROR_INTERNO"
  | "TIEMPO_AGOTADO"
  | "RED_NO_DISPONIBLE"
  | "SOLICITUD_CANCELADA";

export interface ErrorAplicacion {
  readonly codigo: CodigoError;
  readonly mensaje: string;
  readonly solicitudId?: string;
  readonly reintentarEnSegundos?: number;
  readonly pendientes?: readonly PendienteCompartir[];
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
