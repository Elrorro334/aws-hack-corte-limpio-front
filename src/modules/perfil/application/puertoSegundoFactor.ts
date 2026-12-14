import type { Result } from "@/shared/core/result";
import type { AltaSegundoFactor, EstadoSegundoFactor } from "../domain/segundoFactor";

export interface SegundoFactorGateway {
  obtener(): Promise<Result<EstadoSegundoFactor>>;
  iniciar(): Promise<Result<AltaSegundoFactor>>;
  confirmar(codigo: string): Promise<Result<EstadoSegundoFactor>>;
  desactivar(): Promise<Result<EstadoSegundoFactor>>;
}
