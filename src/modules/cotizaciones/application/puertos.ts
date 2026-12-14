import type { Result } from "@/shared/core/result";
import type {
  Cotizacion,
  FiltrosCotizaciones,
  MaterialCatalogo,
  PaginaCotizaciones,
  PartidaEntrada,
  ResultadoBusquedaCotizaciones,
  ResumenCotizacionesUsuario,
} from "../domain/modelos";

export interface SolicitudGenerarBorrador {
  descripcion: string;
  cliente?: string;
  imagenes?: readonly string[];
  idempotencyKey: string;
}

export interface ConsultaListado {
  archivadas?: boolean;
  cursor?: string;
  limite?: number;
}

export interface ConsultaBusqueda extends FiltrosCotizaciones {
  cursor?: string;
  limite?: number;
  signal?: AbortSignal;
}

export interface CotizacionesGateway {
  generarBorrador(solicitud: SolicitudGenerarBorrador): Promise<Result<Cotizacion>>;
  obtenerCotizacion(id: string): Promise<Result<Cotizacion>>;
  actualizarPartidas(id: string, partidas: PartidaEntrada[]): Promise<Result<Cotizacion>>;
  obtenerCatalogo(): Promise<Result<MaterialCatalogo[]>>;
  listarCotizaciones(consulta?: ConsultaListado): Promise<Result<PaginaCotizaciones>>;
  cambiarArchivo(id: string, archivada: boolean): Promise<Result<Cotizacion>>;
  buscarCotizaciones(consulta: ConsultaBusqueda): Promise<Result<ResultadoBusquedaCotizaciones>>;
  obtenerResumen(): Promise<Result<ResumenCotizacionesUsuario>>;
}
