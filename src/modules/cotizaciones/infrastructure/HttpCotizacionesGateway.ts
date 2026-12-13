import { exito, type Result } from "@/shared/core/result";
import type { components } from "@/shared/infrastructure/api/tipos";
import { ejecutarFetchJson, TIMEOUT_DEFECTO_MS } from "@/shared/infrastructure/http";
import type { CotizacionesGateway, SolicitudGenerarBorrador } from "../application/puertos";
import type { Cotizacion, MaterialCatalogo, PartidaEntrada } from "../domain/modelos";
import {
  mapearCatalogo,
  mapearCotizacion,
  mapearPartidaEntradaADto,
  type CatalogoDto,
  type CotizacionDto,
} from "./mapeadores";

type GenerarBorradorBody = components["schemas"]["GenerarBorradorSolicitud"];
type ActualizarPartidasBody = components["schemas"]["ActualizarPartidasSolicitud"];

export class HttpCotizacionesGateway implements CotizacionesGateway {
  constructor(private readonly timeoutMs = TIMEOUT_DEFECTO_MS) {}

  async generarBorrador(solicitud: SolicitudGenerarBorrador): Promise<Result<Cotizacion>> {
    const cuerpo: GenerarBorradorBody = {
      descripcion: solicitud.descripcion,
      ...(solicitud.cliente ? { cliente: solicitud.cliente } : {}),
    };

    const res = await this.conRenovacion<CotizacionDto>("/api/cotizaciones/borradores", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": solicitud.idempotencyKey,
      },
      body: JSON.stringify(cuerpo),
    });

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

  private async conRenovacion<T>(url: string, init: RequestInit): Promise<Result<T>> {
    const primero = await ejecutarFetchJson<T>(url, init, this.timeoutMs);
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

    return ejecutarFetchJson<T>(url, init, this.timeoutMs);
  }
}
