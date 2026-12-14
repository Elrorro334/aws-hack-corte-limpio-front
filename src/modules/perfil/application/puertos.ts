import type { Result } from "@/shared/core/result";
import type { PerfilTaller, PerfilTallerEntrada } from "../domain/modelos";

export interface PerfilGateway {
  obtenerPerfil(): Promise<Result<PerfilTaller | null>>;
  guardarPerfil(entrada: PerfilTallerEntrada): Promise<Result<PerfilTaller>>;
}
