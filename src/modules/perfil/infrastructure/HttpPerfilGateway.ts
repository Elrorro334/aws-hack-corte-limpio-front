import { exito, type Result } from "@/shared/core/result";
import { ejecutarFetchJson } from "@/shared/infrastructure/http";
import type { PerfilGateway } from "../application/puertos";
import type { PerfilTaller, PerfilTallerEntrada } from "../domain/modelos";

export class HttpPerfilGateway implements PerfilGateway {
  async obtenerPerfil(): Promise<Result<PerfilTaller | null>> {
    const res = await ejecutarFetchJson<PerfilTaller>("/api/perfil", { method: "GET" });
    if (!res.ok && res.error.codigo === "PERFIL_NO_ENCONTRADO") {
      return exito(null);
    }
    return res;
  }

  async guardarPerfil(entrada: PerfilTallerEntrada): Promise<Result<PerfilTaller>> {
    return ejecutarFetchJson<PerfilTaller>("/api/perfil", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entrada),
    });
  }
}
