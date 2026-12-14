import type { Result } from "@/shared/core/result";
import type {
  Cotizacion,
  MaterialCatalogo,
  PaginaCotizaciones,
  PartidaEntrada,
} from "../domain/modelos";

export interface SolicitudGenerarBorrador {
  descripcion: string;
  cliente?: string;
  idempotencyKey: string;
}

export interface ConsultaListado {
  archivadas?: boolean;
  cursor?: string;
  limite?: number;
}

export interface CotizacionesGateway {
  generarBorrador(solicitud: SolicitudGenerarBorrador): Promise<Result<Cotizacion>>;
  obtenerCotizacion(id: string): Promise<Result<Cotizacion>>;
  actualizarPartidas(id: string, partidas: PartidaEntrada[]): Promise<Result<Cotizacion>>;
  obtenerCatalogo(): Promise<Result<MaterialCatalogo[]>>;
  listarCotizaciones(consulta?: ConsultaListado): Promise<Result<PaginaCotizaciones>>;
  cambiarArchivo(id: string, archivada: boolean): Promise<Result<Cotizacion>>;
}
