import type { Result } from "@/shared/core/result";
import { ejecutarFetchJson } from "@/shared/infrastructure/http";
import type { CargasGateway } from "../application/puertos";

const TIMEOUT_CARGA_COMPLETA_MS = 40_000;

export class HttpCargasGateway implements CargasGateway {
  async subirImagen(blob: Blob, nombre = "imagen.jpg"): Promise<Result<{ readonly id: string }>> {
    const formData = new FormData();
    formData.append("archivo", blob, nombre);
    return ejecutarFetchJson<{ readonly id: string }>(
      "/api/cargas/imagenes",
      {
        method: "POST",
        body: formData,
      },
      TIMEOUT_CARGA_COMPLETA_MS,
    );
  }
}
