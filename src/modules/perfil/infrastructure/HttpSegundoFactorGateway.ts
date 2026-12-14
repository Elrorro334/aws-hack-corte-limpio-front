import type { Result } from "@/shared/core/result";
import { ejecutarFetchJson } from "@/shared/infrastructure/http";
import type { SegundoFactorGateway } from "../application/puertoSegundoFactor";
import type { AltaSegundoFactor, EstadoSegundoFactor } from "../domain/segundoFactor";

const RUTA = "/api/cuenta/segundo-factor";

export class HttpSegundoFactorGateway implements SegundoFactorGateway {
  private async ejecutarConRenovacion<T>(init: RequestInit): Promise<Result<T>> {
    const primero = await ejecutarFetchJson<T>(RUTA, init);
    if (primero.ok || primero.error.codigo !== "NO_AUTENTICADO") {
      return primero;
    }
    const renovacion = await ejecutarFetchJson<{ renovada: boolean }>("/api/auth/refresh", {
      method: "POST",
    });
    return renovacion.ok && renovacion.valor.renovada ? ejecutarFetchJson<T>(RUTA, init) : primero;
  }

  obtener(): Promise<Result<EstadoSegundoFactor>> {
    return this.ejecutarConRenovacion({ method: "GET" });
  }

  iniciar(): Promise<Result<AltaSegundoFactor>> {
    return this.ejecutarConRenovacion({ method: "POST" });
  }

  confirmar(codigo: string): Promise<Result<EstadoSegundoFactor>> {
    return this.ejecutarConRenovacion({
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo }),
    });
  }

  desactivar(): Promise<Result<EstadoSegundoFactor>> {
    return this.ejecutarConRenovacion({ method: "DELETE" });
  }
}
