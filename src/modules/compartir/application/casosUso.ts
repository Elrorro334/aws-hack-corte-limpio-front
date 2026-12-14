import { exito, fallo, type Result } from "@/shared/core/result";
import type { CompartidoCotizacion } from "../domain/modelos";
import type {
  CompartirGateway,
  CotizacionClienteActualizado,
  OpcionesCompartir,
} from "./puertos";

export interface ResultadoPrepararCompartido {
  readonly compartido: CompartidoCotizacion;
  readonly actualizado: boolean;
}

export interface CasosUsoCompartir {
  cambiarCliente(id: string, cliente: string): Promise<Result<CotizacionClienteActualizado>>;
  obtenerCompartido(id: string): Promise<Result<CompartidoCotizacion | null>>;
  prepararCompartido(id: string): Promise<Result<ResultadoPrepararCompartido>>;
  actualizarEnlace(id: string, opciones?: OpcionesCompartir): Promise<Result<CompartidoCotizacion>>;
  nuevoEnlace(id: string): Promise<Result<CompartidoCotizacion>>;
  revocar(id: string): Promise<Result<void>>;
}

export function crearCasosUsoCompartir(gateway: CompartirGateway): CasosUsoCompartir {
  return {
    async cambiarCliente(id: string, cliente: string) {
      const limpio = cliente.trim();
      if (limpio.length === 0 || limpio.length > 120) {
        return fallo({
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "El nombre del cliente debe tener entre 1 y 120 caracteres.",
        });
      }
      return gateway.cambiarCliente(id, limpio);
    },

    obtenerCompartido(id: string) {
      return gateway.obtenerCompartido(id);
    },

    async prepararCompartido(id: string) {
      const actual = await gateway.obtenerCompartido(id);
      if (!actual.ok) {
        return actual;
      }

      if (actual.valor === null) {
        const creado = await gateway.compartir(id, {});
        if (!creado.ok) {
          return creado;
        }
        return exito({ compartido: creado.valor, actualizado: false });
      }

      if (actual.valor.desactualizado) {
        const actualizado = await gateway.compartir(id, {});
        if (!actualizado.ok) {
          return actualizado;
        }
        return exito({ compartido: actualizado.valor, actualizado: true });
      }

      return exito({ compartido: actual.valor, actualizado: false });
    },

    actualizarEnlace(id: string, opciones?: OpcionesCompartir) {
      return gateway.compartir(id, opciones ?? {});
    },

    nuevoEnlace(id: string) {
      return gateway.compartir(id, { nuevoEnlace: true });
    },

    revocar(id: string) {
      return gateway.revocar(id);
    },
  };
}
