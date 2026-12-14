import { exito, type Result } from "@/shared/core/result";
import { ejecutarFetchJson } from "@/shared/infrastructure/http";
import type {
  CompartirGateway,
  CotizacionClienteActualizado,
  OpcionesCompartir,
} from "../application/puertos";
import type { CompartidoCotizacion } from "../domain/modelos";

export class HttpCompartirGateway implements CompartirGateway {
  async cambiarCliente(
    id: string,
    cliente: string,
  ): Promise<Result<CotizacionClienteActualizado>> {
    return ejecutarFetchJson<CotizacionClienteActualizado>(
      `/api/cotizaciones/${encodeURIComponent(id)}/cliente`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cliente }),
      },
    );
  }

  async obtenerCompartido(id: string): Promise<Result<CompartidoCotizacion | null>> {
    const res = await ejecutarFetchJson<CompartidoCotizacion>(
      `/api/cotizaciones/${encodeURIComponent(id)}/compartido`,
      { method: "GET" },
    );
    if (!res.ok && res.error.codigo === "ENLACE_NO_ENCONTRADO") {
      return exito(null);
    }
    return res;
  }

  async compartir(
    id: string,
    opciones: OpcionesCompartir = {},
  ): Promise<Result<CompartidoCotizacion>> {
    return ejecutarFetchJson<CompartidoCotizacion>(
      `/api/cotizaciones/${encodeURIComponent(id)}/compartido`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opciones),
      },
    );
  }

  async revocar(id: string): Promise<Result<void>> {
    return ejecutarFetchJson<void>(
      `/api/cotizaciones/${encodeURIComponent(id)}/compartido`,
      { method: "DELETE" },
    );
  }
}
