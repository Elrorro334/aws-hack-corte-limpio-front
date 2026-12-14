// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ESQUEMA_ACTUALIZAR_MATERIAL,
  ESQUEMA_AJUSTE_MASIVO,
  ESQUEMA_CATEGORIA_CATALOGO,
  ESQUEMA_CLAVE_MATERIAL,
  esUuidValido,
  validarCrearMaterial,
} from "./esquemas";

describe("server/catalogo/esquemas", () => {
  it("validaDecimalesYCategoriasYClavesConAnclasExactas", () => {
    expect(ESQUEMA_CATEGORIA_CATALOGO.safeParse("vidrio").success).toBe(true);
    expect(ESQUEMA_CATEGORIA_CATALOGO.safeParse("perfil").success).toBe(true);
    expect(ESQUEMA_CATEGORIA_CATALOGO.safeParse("mano_obra").success).toBe(true);
    expect(ESQUEMA_CATEGORIA_CATALOGO.safeParse("").success).toBe(false);

    expect(ESQUEMA_CLAVE_MATERIAL.safeParse("claro_6mm").success).toBe(true);
    expect(ESQUEMA_CLAVE_MATERIAL.safeParse("a".repeat(80)).success).toBe(true);
    expect(ESQUEMA_CLAVE_MATERIAL.safeParse("a".repeat(81)).success).toBe(false);
    expect(ESQUEMA_CLAVE_MATERIAL.safeParse("!claro_6mm").success).toBe(false);
    expect(ESQUEMA_CLAVE_MATERIAL.safeParse("claro_6mm!").success).toBe(false);

    // 0, 1 y 2 decimales permitidos; 3 rechazados
    expect(ESQUEMA_AJUSTE_MASIVO.safeParse({ categoria: "vidrio", porcentaje: 10 }).success).toBe(true);
    expect(ESQUEMA_AJUSTE_MASIVO.safeParse({ categoria: "vidrio", porcentaje: 10.5 }).success).toBe(true);
    expect(ESQUEMA_AJUSTE_MASIVO.safeParse({ categoria: "vidrio", porcentaje: 10.25 }).success).toBe(true);
    expect(ESQUEMA_AJUSTE_MASIVO.safeParse({ categoria: "mano_obra", porcentaje: -50 }).success).toBe(true);
    expect(ESQUEMA_AJUSTE_MASIVO.safeParse({ categoria: "perfil", porcentaje: 10.125 }).success).toBe(false);
    expect(ESQUEMA_AJUSTE_MASIVO.safeParse({ categoria: "perfil", porcentaje: 0 }).success).toBe(false);
  });

  it("esUuidValido_RecortaEspaciosYExigeAnclasInicioYFin", () => {
    expect(esUuidValido("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(esUuidValido("  11111111-1111-4111-8111-111111111111  ")).toBe(true);
    expect(esUuidValido("x11111111-1111-4111-8111-111111111111")).toBe(false);
    expect(esUuidValido("11111111-1111-4111-8111-111111111111x")).toBe(false);
    expect(esUuidValido(null)).toBe(false);
    expect(esUuidValido("")).toBe(false);
  });

  it("ESQUEMA_ACTUALIZAR_MATERIAL_AceptaCualquierCampoValidoYRechazaVacio", () => {
    expect(ESQUEMA_ACTUALIZAR_MATERIAL.safeParse({ precioUnitario: 125.55 }).success).toBe(true);
    expect(ESQUEMA_ACTUALIZAR_MATERIAL.safeParse({ activo: false }).success).toBe(true);
    expect(ESQUEMA_ACTUALIZAR_MATERIAL.safeParse({ nombre: "ab" }).success).toBe(true);
    expect(ESQUEMA_ACTUALIZAR_MATERIAL.safeParse({ nombre: "  a  " }).success).toBe(false);
    expect(ESQUEMA_ACTUALIZAR_MATERIAL.safeParse({ nombre: "!Claro" }).success).toBe(false);
    expect(ESQUEMA_ACTUALIZAR_MATERIAL.safeParse({ nombre: "Claro!" }).success).toBe(false);
    expect(ESQUEMA_ACTUALIZAR_MATERIAL.safeParse({}).success).toBe(false);
  });

  it("validarCrearMaterial_ValidaVidrioPerfilManoObraYMensajesExactos", () => {
    // Error de esquema general
    expect(validarCrearMaterial({ categoria: "desconocida", precioUnitario: 100 })).toEqual({
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los datos del material no son válidos.",
    });

    // Nombre / línea / acabado con espacios o caracteres no permitidos
    expect(validarCrearMaterial({ categoria: "vidrio", nombre: "  a  ", precioUnitario: 100 })).toEqual({
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los datos del material no son válidos.",
    });
    expect(validarCrearMaterial({ categoria: "perfil", linea: "   ", acabado: "A", precioUnitario: 100 })).toEqual({
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los datos del material no son válidos.",
    });
    expect(validarCrearMaterial({ categoria: "perfil", linea: "A", acabado: "<bad>", precioUnitario: 100 })).toEqual({
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los datos del material no son válidos.",
    });

    // Límites exactos aceptados (nombre=2, linea=1, acabado=1, precio con 2 decimales)
    expect(validarCrearMaterial({ categoria: "vidrio", nombre: "ab", precioUnitario: 10.25 }).ok).toBe(true);
    expect(
      validarCrearMaterial({ categoria: "perfil", linea: "A", acabado: "B", precioUnitario: 10.25 }).ok,
    ).toBe(true);

    // Mano de obra prohibida
    expect(validarCrearMaterial({ categoria: "mano_obra", nombre: "Armado", precioUnitario: 100 })).toEqual({
      ok: false,
      codigo: "CATEGORIA_NO_PERMITIDA",
      mensaje: "No es posible crear materiales en la categoría de mano de obra.",
    });

    // Vidrio sin nombre o con campos de perfil
    const errorVidrio = {
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Para crear un vidrio se requiere nombre y precio unitario.",
    };
    expect(validarCrearMaterial({ categoria: "vidrio", precioUnitario: 100 })).toEqual(errorVidrio);
    expect(
      validarCrearMaterial({ categoria: "vidrio", nombre: "Claro", linea: "L2", precioUnitario: 100 }),
    ).toEqual(errorVidrio);
    expect(
      validarCrearMaterial({ categoria: "vidrio", nombre: "Claro", acabado: "Natural", precioUnitario: 100 }),
    ).toEqual(errorVidrio);

    // Perfil sin línea, sin acabado, o con nombre
    const errorPerfil = {
      ok: false,
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Para crear un perfil se requieren línea, acabado y precio unitario.",
    };
    expect(validarCrearMaterial({ categoria: "perfil", linea: "L2", precioUnitario: 100 })).toEqual(errorPerfil);
    expect(validarCrearMaterial({ categoria: "perfil", acabado: "Natural", precioUnitario: 100 })).toEqual(errorPerfil);
    expect(
      validarCrearMaterial({
        categoria: "perfil",
        linea: "L2",
        acabado: "Natural",
        nombre: "Duplicado",
        precioUnitario: 100,
      }),
    ).toEqual(errorPerfil);
  });
});
