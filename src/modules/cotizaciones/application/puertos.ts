import type { Result } from "@/shared/core/result";
import type { Cotizacion, MaterialCatalogo, PartidaEntrada } from "../domain/modelos";

export interface SolicitudGenerarBorrador {
  descripcion: string;
  cliente?: string;
  idempotencyKey: string;
}

export interface CotizacionesGateway {
  generarBorrador(solicitud: SolicitudGenerarBorrador): Promise<Result<Cotizacion>>;
  obtenerCotizacion(id: string): Promise<Result<Cotizacion>>;
  actualizarPartidas(id: string, partidas: PartidaEntrada[]): Promise<Result<Cotizacion>>;
  obtenerCatalogo(): Promise<Result<MaterialCatalogo[]>>;
}
