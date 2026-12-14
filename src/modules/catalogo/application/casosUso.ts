import {
  exito,
  fallo,
  type ErrorAplicacion,
  type Result,
} from "@/shared/core/result";
import type {
  AjusteMasivoResultado,
  CatalogoPersonal,
  CategoriaCatalogo,
  MaterialPersonal,
  ResultadoAcabadoCreado,
} from "../domain/modelos";
import {
  MAX_ACABADOS_POR_LINEA,
  interpretarPrecio,
  validarNombreMaterial,
  validarPorcentaje,
} from "../domain/reglas";
import type { CatalogoGateway } from "./puertos";

export function traducirErrorCatalogo(error: ErrorAplicacion): ErrorAplicacion {
  if (error.codigo === "MATERIAL_DUPLICADO") {
    return {
      ...error,
      mensaje: "Ya existe un material con ese nombre en tu catálogo",
    };
  }
  if (error.codigo === "LIMITE_MATERIALES") {
    return {
      ...error,
      mensaje: "Llegaste al máximo de 200 materiales propios",
    };
  }
  if (error.codigo === "MATERIAL_NO_ENCONTRADO") {
    return {
      ...error,
      mensaje: "El material ya no existe en tu catálogo.",
    };
  }
  return error;
}

export interface AcabadoBorradorLinea {
  readonly acabado: string;
  readonly precioTexto: string;
}

export interface CasosUsoCatalogo {
  obtenerPersonal(): Promise<Result<CatalogoPersonal>>;
  crearVidrio(nombre: string, precioTexto: string): Promise<Result<MaterialPersonal>>;
  crearPerfil(linea: string, acabado: string, precioTexto: string): Promise<Result<MaterialPersonal>>;
  crearLinea(
    linea: string,
    acabados: readonly AcabadoBorradorLinea[],
  ): Promise<Result<ResultadoAcabadoCreado[]>>;
  actualizarPrecio(
    categoria: CategoriaCatalogo,
    clave: string,
    precioTexto: string,
  ): Promise<Result<MaterialPersonal>>;
  cambiarActivo(
    categoria: CategoriaCatalogo,
    clave: string,
    activo: boolean,
  ): Promise<Result<MaterialPersonal>>;
  renombrarPerfil(
    clave: string,
    campo: "linea" | "acabado",
    texto: string,
  ): Promise<Result<MaterialPersonal>>;
  borrarMaterial(categoria: CategoriaCatalogo, clave: string): Promise<Result<void>>;
  aplicarAjusteMasivo(
    categoria: CategoriaCatalogo,
    porcentajeTexto: string,
    idempotencyKey: string,
  ): Promise<Result<AjusteMasivoResultado>>;
}

function traducirResultado<T>(res: Result<T>): Result<T> {
  return res.ok ? res : fallo(traducirErrorCatalogo(res.error));
}

export function crearCasosUsoCatalogo(gateway: CatalogoGateway): CasosUsoCatalogo {
  return {
    async obtenerPersonal() {
      return traducirResultado(await gateway.obtenerPersonal());
    },

    async crearVidrio(nombre, precioTexto) {
      const nombreVal = validarNombreMaterial(nombre, 2, 60, "nombre");
      if (!nombreVal.ok) {
        return nombreVal;
      }
      const precioVal = interpretarPrecio(precioTexto);
      if (!precioVal.ok) {
        return precioVal;
      }
      return traducirResultado(
        await gateway.crearVidrio({
          nombre: nombreVal.valor,
          precioUnitario: precioVal.valor,
        }),
      );
    },

    async crearPerfil(linea, acabado, precioTexto) {
      const lineaVal = validarNombreMaterial(linea, 1, 40, "línea");
      if (!lineaVal.ok) {
        return lineaVal;
      }
      const acabadoVal = validarNombreMaterial(acabado, 1, 40, "acabado");
      if (!acabadoVal.ok) {
        return acabadoVal;
      }
      const precioVal = interpretarPrecio(precioTexto);
      if (!precioVal.ok) {
        return precioVal;
      }
      return traducirResultado(
        await gateway.crearPerfil({
          linea: lineaVal.valor,
          acabado: acabadoVal.valor,
          precioUnitario: precioVal.valor,
        }),
      );
    },

    async crearLinea(linea, acabados) {
      const lineaVal = validarNombreMaterial(linea, 1, 40, "línea");
      if (!lineaVal.ok) {
        return lineaVal;
      }
      if (acabados.length === 0 || acabados.length > MAX_ACABADOS_POR_LINEA) {
        return fallo({
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: `Agrega entre 1 y ${MAX_ACABADOS_POR_LINEA} acabados para la línea.`,
        });
      }

      const resultados: ResultadoAcabadoCreado[] = [];
      for (const item of acabados) {
        const acabadoVal = validarNombreMaterial(item.acabado, 1, 40, "acabado");
        if (!acabadoVal.ok) {
          resultados.push({
            acabado: item.acabado,
            precioTexto: item.precioTexto,
            ok: false,
            mensajeError: acabadoVal.error.mensaje,
          });
          continue;
        }
        const precioVal = interpretarPrecio(item.precioTexto);
        if (!precioVal.ok) {
          resultados.push({
            acabado: acabadoVal.valor,
            precioTexto: item.precioTexto,
            ok: false,
            mensajeError: precioVal.error.mensaje,
          });
          continue;
        }
        const creado = traducirResultado(
          await gateway.crearPerfil({
            linea: lineaVal.valor,
            acabado: acabadoVal.valor,
            precioUnitario: precioVal.valor,
          }),
        );
        if (creado.ok) {
          resultados.push({
            acabado: acabadoVal.valor,
            precioTexto: item.precioTexto,
            ok: true,
            material: creado.valor,
          });
        } else {
          resultados.push({
            acabado: acabadoVal.valor,
            precioTexto: item.precioTexto,
            ok: false,
            mensajeError: creado.error.mensaje,
          });
        }
      }

      return exito(resultados);
    },

    async actualizarPrecio(categoria, clave, precioTexto) {
      const precioVal = interpretarPrecio(precioTexto);
      if (!precioVal.ok) {
        return precioVal;
      }
      return traducirResultado(
        await gateway.actualizar(categoria, clave, { precioUnitario: precioVal.valor }),
      );
    },

    async cambiarActivo(categoria, clave, activo) {
      return traducirResultado(await gateway.actualizar(categoria, clave, { activo }));
    },

    async renombrarPerfil(clave, campo, texto) {
      const valor = validarNombreMaterial(texto, 1, 40, campo === "linea" ? "línea" : "acabado");
      if (!valor.ok) {
        return valor;
      }
      return traducirResultado(
        await gateway.actualizar("perfil", clave, { [campo]: valor.valor }),
      );
    },

    async borrarMaterial(categoria, clave) {
      return traducirResultado(await gateway.borrar(categoria, clave));
    },

    async aplicarAjusteMasivo(categoria, porcentajeTexto, idempotencyKey) {
      const pctVal = validarPorcentaje(porcentajeTexto);
      if (!pctVal.ok) {
        return pctVal;
      }
      return traducirResultado(
        await gateway.aplicarAjusteMasivo({
          categoria,
          porcentaje: pctVal.valor,
          idempotencyKey,
        }),
      );
    },
  };
}
