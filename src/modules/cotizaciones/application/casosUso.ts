import { fallo, type Result } from "@/shared/core/result";
import type {
  Cotizacion,
  MaterialCatalogo,
  PaginaCotizaciones,
  PartidaEntrada,
} from "../domain/modelos";
import { validarCliente, validarDescripcion } from "../domain/reglas";
import type { ConsultaListado, CotizacionesGateway } from "./puertos";

export interface EntradaGenerarBorrador {
  descripcion: string;
  cliente?: string;
  idempotencyKey: string;
}

export interface CasosUsoCotizaciones {
  generarBorrador(entrada: EntradaGenerarBorrador): Promise<Result<Cotizacion>>;
  obtenerCotizacion(id: string): Promise<Result<Cotizacion>>;
  actualizarPartidas(id: string, partidas: PartidaEntrada[]): Promise<Result<Cotizacion>>;
  obtenerCatalogo(): Promise<Result<MaterialCatalogo[]>>;
  listarCotizaciones(consulta?: ConsultaListado): Promise<Result<PaginaCotizaciones>>;
  cambiarArchivo(id: string, archivada: boolean): Promise<Result<Cotizacion>>;
}

export function crearCasosUsoCotizaciones(gateway: CotizacionesGateway): CasosUsoCotizaciones {
  return {
    async generarBorrador(entrada) {
      const desc = validarDescripcion(entrada.descripcion);
      if (!desc.ok) {
        return desc;
      }

      const cli = validarCliente(entrada.cliente);
      if (!cli.ok) {
        return cli;
      }

      return gateway.generarBorrador({
        descripcion: desc.valor,
        cliente: cli.valor,
        idempotencyKey: entrada.idempotencyKey,
      });
    },

    async obtenerCotizacion(id) {
      const limpio = id.trim();
      if (limpio.length === 0) {
        return fallo({
          codigo: "COTIZACION_NO_ENCONTRADA",
          mensaje: "No existe una cotización con ese identificador.",
        });
      }

      return gateway.obtenerCotizacion(limpio);
    },

    async actualizarPartidas(id, partidas) {
      const limpio = id.trim();
      if (limpio.length === 0) {
        return fallo({
          codigo: "COTIZACION_NO_ENCONTRADA",
          mensaje: "No existe una cotización con ese identificador.",
        });
      }

      if (partidas.length === 0) {
        return fallo({
          codigo: "PARTIDAS_INVALIDAS",
          mensaje: "Debes enviar al menos una partida para recalcular.",
        });
      }

      for (const partida of partidas) {
        if (!Number.isInteger(partida.cantidad) || partida.cantidad < 1) {
          return fallo({
            codigo: "PARTIDAS_INVALIDAS",
            mensaje: "Cada partida debe tener una cantidad entera de al menos 1.",
          });
        }
      }

      return gateway.actualizarPartidas(limpio, partidas);
    },

    async obtenerCatalogo() {
      return gateway.obtenerCatalogo();
    },

    async listarCotizaciones(consulta) {
      return gateway.listarCotizaciones(consulta);
    },

    async cambiarArchivo(id, archivada) {
      const limpio = id.trim();
      if (limpio.length === 0) {
        return fallo({
          codigo: "COTIZACION_NO_ENCONTRADA",
          mensaje: "No existe una cotización con ese identificador.",
        });
      }

      return gateway.cambiarArchivo(limpio, archivada);
    },
  };
}
