import type { Result } from "@/shared/core/result";
import type { CompartidoCotizacion } from "../domain/modelos";

export interface OpcionesCompartir {
  readonly vigenciaDias?: number;
  readonly nuevoEnlace?: boolean;
}

export interface CotizacionClienteActualizado {
  readonly id: string;
  readonly cliente: string | null;
}

export interface CompartirGateway {
  cambiarCliente(id: string, cliente: string): Promise<Result<CotizacionClienteActualizado>>;
  obtenerCompartido(id: string): Promise<Result<CompartidoCotizacion | null>>;
  compartir(id: string, opciones?: OpcionesCompartir): Promise<Result<CompartidoCotizacion>>;
  revocar(id: string): Promise<Result<void>>;
}
