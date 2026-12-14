import type { Result } from "@/shared/core/result";
import type { PerfilTaller, PerfilTallerEntrada } from "../domain/modelos";
import { validarPerfilEntrada } from "../domain/reglas";
import type { PerfilGateway } from "./puertos";

export interface CasosUsoPerfil {
  obtenerPerfil(): Promise<Result<PerfilTaller | null>>;
  guardarPerfil(entrada: PerfilTallerEntrada): Promise<Result<PerfilTaller>>;
}

export function crearCasosUsoPerfil(gateway: PerfilGateway): CasosUsoPerfil {
  return {
    obtenerPerfil() {
      return gateway.obtenerPerfil();
    },

    async guardarPerfil(entrada: PerfilTallerEntrada) {
      const validada = validarPerfilEntrada(entrada);
      if (!validada.ok) {
        return validada;
      }
      return gateway.guardarPerfil(validada.valor);
    },
  };
}
