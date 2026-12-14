import { exito, type Result } from "@/shared/core/result";
import type { components } from "@/shared/infrastructure/api/tipos";
import { ejecutarFetchJson, TIMEOUT_DEFECTO_MS } from "@/shared/infrastructure/http";
import type {
  ConsultaBusqueda,
  ConsultaListado,
  CotizacionesGateway,
  SolicitudGenerarBorrador,
} from "../application/puertos";
import type {
  Cotizacion,
  MaterialCatalogo,
  PaginaCotizaciones,
  PartidaEntrada,
  ResultadoBusquedaCotizaciones,
  ResumenCotizacionesUsuario,
} from "../domain/modelos";
import {
  mapearCatalogo,
  mapearCotizacion,
  mapearPaginaCotizaciones,
  mapearPartidaEntradaADto,
  mapearResultadoBusqueda,
  mapearResumenUsuario,
  type CatalogoDto,
  type CotizacionDto,
  type ListaCotizacionesDto,
  type ResultadoBusquedaDto,
  type ResumenCotizacionesDto,
} from "./mapeadores";

type GenerarBorradorBody = components["schemas"]["GenerarBorradorSolicitud"];
type ActualizarPartidasBody = components["schemas"]["ActualizarPartidasSolicitud"];
type CambiarArchivoBody = components["schemas"]["CambiarArchivoSolicitud"];
type BuscarCotizacionesBody = components["schemas"]["BuscarCotizacionesSolicitud"];

const LIMITE_LISTADO_DEFECTO = 20;
const TIMEOUT_BORRADOR_CON_IMAGENES_MS = 30_000;

export class HttpCotizacionesGateway implements CotizacionesGateway {
  constructor(private readonly timeoutMs = TIMEOUT_DEFECTO_MS) {}

  async generarBorrador(solicitud: SolicitudGenerarBorrador): Promise<Result<Cotizacion>> {
    const cuerpo: GenerarBorradorBody = {
      descripcion: solicitud.descripcion,
      ...(solicitud.cliente ? { cliente: solicitud.cliente } : {}),
      ...(solicitud.imagenes && solicitud.imagenes.length > 0
        ? { imagenes: [...solicitud.imagenes] }
        : {}),
    };

    const res = await this.conRenovacion<CotizacionDto>("/api/cotizaciones/borradores", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": solicitud.idempotencyKey,
      },
      body: JSON.stringify(cuerpo),
    }, cuerpo.imagenes ? TIMEOUT_BORRADOR_CON_IMAGENES_MS : this.timeoutMs);

    return res.ok ? exito(mapearCotizacion(res.valor)) : res;
  }

  async obtenerCotizacion(id: string): Promise<Result<Cotizacion>> {
    const res = await this.conRenovacion<CotizacionDto>(
      `/api/cotizaciones/${encodeURIComponent(id)}`,
      { method: "GET" },
    );
    return res.ok ? exito(mapearCotizacion(res.valor)) : res;
  }

  async actualizarPartidas(id: string, partidas: PartidaEntrada[]): Promise<Result<Cotizacion>> {
    const cuerpo: ActualizarPartidasBody = {
      partidas: partidas.map(mapearPartidaEntradaADto),
    };

    const res = await this.conRenovacion<CotizacionDto>(
      `/api/cotizaciones/${encodeURIComponent(id)}/partidas`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      },
    );

    return res.ok ? exito(mapearCotizacion(res.valor)) : res;
  }

  async obtenerCatalogo(): Promise<Result<MaterialCatalogo[]>> {
    const res = await this.conRenovacion<CatalogoDto>("/api/catalogo", { method: "GET" });
    return res.ok ? exito(mapearCatalogo(res.valor)) : res;
  }

  async listarCotizaciones(consulta?: ConsultaListado): Promise<Result<PaginaCotizaciones>> {
    const params = new URLSearchParams();
    params.set("limite", String(consulta?.limite ?? LIMITE_LISTADO_DEFECTO));
    if (consulta?.archivadas !== undefined) {
      params.set("archivadas", consulta.archivadas ? "true" : "false");
    }
    if (consulta?.cursor) {
      params.set("cursor", consulta.cursor);
    }

    const res = await this.conRenovacion<ListaCotizacionesDto>(
      `/api/cotizaciones?${params.toString()}`,
      { method: "GET" },
    );
    return res.ok ? exito(mapearPaginaCotizaciones(res.valor)) : res;
  }

  async cambiarArchivo(id: string, archivada: boolean): Promise<Result<Cotizacion>> {
    const cuerpo: CambiarArchivoBody = { archivada };
    const res = await this.conRenovacion<CotizacionDto>(
      `/api/cotizaciones/${encodeURIComponent(id)}/archivo`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      },
    );
    return res.ok ? exito(mapearCotizacion(res.valor)) : res;
  }

  async buscarCotizaciones(
    consulta: ConsultaBusqueda,
  ): Promise<Result<ResultadoBusquedaCotizaciones>> {
    const cuerpo: BuscarCotizacionesBody = {
      estado: consulta.estado ?? "todas",
      archivadas: consulta.archivadas ?? false,
      limite: consulta.limite ?? LIMITE_LISTADO_DEFECTO,
      ...(consulta.q ? { q: consulta.q } : {}),
      ...(consulta.desde ? { desde: consulta.desde } : {}),
      ...(consulta.hasta ? { hasta: consulta.hasta } : {}),
      ...(consulta.cursor ? { cursor: consulta.cursor } : {}),
    };

    const res = await this.conRenovacion<ResultadoBusquedaDto>("/api/cotizaciones/busquedas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
      signal: consulta.signal,
    });
    return res.ok ? exito(mapearResultadoBusqueda(res.valor)) : res;
  }

  async obtenerResumen(): Promise<Result<ResumenCotizacionesUsuario>> {
    const res = await this.conRenovacion<ResumenCotizacionesDto>("/api/cotizaciones/resumen", {
      method: "GET",
    });
    return res.ok ? exito(mapearResumenUsuario(res.valor)) : res;
  }

  private async conRenovacion<T>(url: string, init: RequestInit, timeoutMs = this.timeoutMs): Promise<Result<T>> {
    const primero = await ejecutarFetchJson<T>(url, init, timeoutMs);
    if (primero.ok || primero.error.codigo !== "NO_AUTENTICADO") {
      return primero;
    }

    const renovacion = await ejecutarFetchJson<{ renovada: boolean }>(
      "/api/auth/refresh",
      { method: "POST" },
      this.timeoutMs,
    );

    if (!renovacion.ok || !renovacion.valor.renovada) {
      return primero;
    }

    return ejecutarFetchJson<T>(url, init, timeoutMs);
  }
}
