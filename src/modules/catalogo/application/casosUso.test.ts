import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { MaterialPersonal } from "../domain/modelos";
import { crearCasosUsoCatalogo, traducirErrorCatalogo } from "./casosUso";
import type { CatalogoGateway } from "./puertos";

const VIDRIO_EJEMPLO: MaterialPersonal = {
  clave: "templado_10mm",
  nombre: "Vidrio templado 10 mm",
  categoria: "vidrio",
  unidad: "m2",
  precioUnitario: 680,
  moneda: "MXN",
  origen: "propio",
  activo: true,
};

function crearGatewayMock(overrides?: Partial<CatalogoGateway>): CatalogoGateway {
  return {
    obtenerPersonal: vi.fn(async () =>
      exito({ materiales: [VIDRIO_EJEMPLO], limites: { propios: 1, maximoPropios: 200 } }),
    ),
    crearVidrio: vi.fn(async () => exito(VIDRIO_EJEMPLO)),
    crearPerfil: vi.fn(async ({ linea, acabado, precioUnitario }) =>
      exito({
        clave: `${linea.toLowerCase()}_${acabado.toLowerCase()}`,
        nombre: `${linea} ${acabado}`,
        categoria: "perfil" as const,
        unidad: "ml" as const,
        precioUnitario,
        moneda: "MXN" as const,
        origen: "propio" as const,
        activo: true,
        linea,
        acabado,
      }),
    ),
    actualizar: vi.fn(async () => exito(VIDRIO_EJEMPLO)),
    borrar: vi.fn(async () => exito(undefined)),
    aplicarAjusteMasivo: vi.fn(async ({ categoria, porcentaje }) =>
      exito({ categoria, porcentaje, actualizados: 5 }),
    ),
    ...overrides,
  };
}

describe("catalogo/application/casosUso (T-003)", () => {
  it("traducirErrorCatalogo_MapeaDuplicadoLimiteYNoEncontrado", () => {
    expect(
      traducirErrorCatalogo({ codigo: "MATERIAL_DUPLICADO", mensaje: "orig" }).mensaje,
    ).toBe("Ya existe un material con ese nombre en tu catálogo");
    expect(
      traducirErrorCatalogo({ codigo: "LIMITE_MATERIALES", mensaje: "orig" }).mensaje,
    ).toBe("Llegaste al máximo de 200 materiales propios");
    expect(
      traducirErrorCatalogo({ codigo: "MATERIAL_NO_ENCONTRADO", mensaje: "orig" }).mensaje,
    ).toBe("El material ya no existe en tu catálogo.");
    expect(
      traducirErrorCatalogo({ codigo: "ERROR_INTERNO", mensaje: "Otro" }).mensaje,
    ).toBe("Otro");
  });

  it("crearVidrio_ValidaLocalmenteAntesDeLlamarGatewayYTraduce409", async () => {
    const gateway = crearGatewayMock({
      crearVidrio: vi
        .fn()
        .mockResolvedValueOnce(exito(VIDRIO_EJEMPLO))
        .mockResolvedValueOnce(fallo({ codigo: "MATERIAL_DUPLICADO", mensaje: "Dup" })),
    });
    const casos = crearCasosUsoCatalogo(gateway);

    const nombreInvalido = await casos.crearVidrio("a", "350");
    expect(nombreInvalido.ok).toBe(false);
    if (!nombreInvalido.ok) {
      expect(nombreInvalido.error.mensaje).toContain("nombre");
    }
    expect((await casos.crearVidrio("Claro 6mm", "0")).ok).toBe(false);
    expect(gateway.crearVidrio).not.toHaveBeenCalled();

    const ok = await casos.crearVidrio("  Vidrio templado 10 mm ", "$680.00");
    expect(ok).toEqual(exito(VIDRIO_EJEMPLO));
    expect(gateway.crearVidrio).toHaveBeenCalledWith({
      nombre: "Vidrio templado 10 mm",
      precioUnitario: 680,
    });

    const dup = await casos.crearVidrio("Vidrio templado 10 mm", "680");
    expect(dup.ok).toBe(false);
    if (!dup.ok) {
      expect(dup.error.mensaje).toBe("Ya existe un material con ese nombre en tu catálogo");
    }
  });

  it("CA_006_04_crearLinea_EnviaEnSecuenciaYReportaResultadoPorAcabado", async () => {
    const orden: string[] = [];
    const gateway = crearGatewayMock({
      crearPerfil: vi.fn(async ({ linea, acabado, precioUnitario }) => {
        orden.push(acabado);
        if (acabado === "Negro") {
          return fallo({ codigo: "MATERIAL_DUPLICADO", mensaje: "Ya existe" });
        }
        return exito<MaterialPersonal>({
          clave: "eurovent_35_natural",
          nombre: `${linea} ${acabado}`,
          categoria: "perfil",
          unidad: "ml",
          precioUnitario,
          moneda: "MXN",
          origen: "propio",
          activo: true,
          linea,
          acabado,
        });
      }),
    });
    const casos = crearCasosUsoCatalogo(gateway);

    // Validaciones de línea y cantidad de acabados
    const lineaVacia = await casos.crearLinea("", [{ acabado: "Natural", precioTexto: "200" }]);
    expect(lineaVacia.ok).toBe(false);
    if (!lineaVacia.ok) {
      expect(lineaVacia.error.mensaje).toContain("línea");
    }
    expect(await casos.crearLinea("Eurovent 35", [])).toEqual(
      fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Agrega entre 1 y 10 acabados para la línea.",
      }),
    );
    expect(
      await casos.crearLinea(
        "Eurovent 35",
        Array.from({ length: 11 }, (_, i) => ({ acabado: `A${i}`, precioTexto: "100" })),
      ),
    ).toEqual(
      fallo({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Agrega entre 1 y 10 acabados para la línea.",
      }),
    );
    expect(gateway.crearPerfil).not.toHaveBeenCalled();

    // Exactamente 10 acabados está permitido (límite superior inclusivo)
    const diezRes = await casos.crearLinea(
      "Linea Diez",
      Array.from({ length: 10 }, (_, i) => ({ acabado: `A${i}`, precioTexto: "100" })),
    );
    expect(diezRes.ok).toBe(true);
    if (diezRes.ok) {
      expect(diezRes.valor).toHaveLength(10);
    }
    orden.length = 0;

    // Secuencia con éxito parcial + validación por renglón + 409
    const res = await casos.crearLinea("Eurovent 35", [
      { acabado: "Natural", precioTexto: "$310.50" },
      { acabado: "Negro", precioTexto: "340" },
      { acabado: "", precioTexto: "200" },
      { acabado: "Blanco", precioTexto: "0" },
    ]);

    expect(orden).toEqual(["Natural", "Negro"]);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.valor).toHaveLength(4);
      expect(res.valor[0]).toMatchObject({ ok: true, acabado: "Natural" });
      expect(res.valor[1]).toEqual({
        ok: false,
        acabado: "Negro",
        precioTexto: "340",
        mensajeError: "Ya existe un material con ese nombre en tu catálogo",
      });
      expect(res.valor[2]?.ok).toBe(false);
      expect(res.valor[2]?.mensajeError).toContain("acabado");
      expect(res.valor[3]?.ok).toBe(false);
    }
  });

  it("crearPerfil_ActualizarPrecio_CambiarActivo_BorrarYAjusteMasivo", async () => {
    const gateway = crearGatewayMock();
    const casos = crearCasosUsoCatalogo(gateway);

    const perfilLineaMal = await casos.crearPerfil("", "Natural", "200");
    expect(perfilLineaMal.ok).toBe(false);
    if (!perfilLineaMal.ok) {
      expect(perfilLineaMal.error.mensaje).toContain("línea");
    }
    const perfilAcabadoMal = await casos.crearPerfil("Eurovent", "", "200");
    expect(perfilAcabadoMal.ok).toBe(false);
    if (!perfilAcabadoMal.ok) {
      expect(perfilAcabadoMal.error.mensaje).toContain("acabado");
    }
    expect((await casos.crearPerfil("Eurovent", "Natural", "abc")).ok).toBe(false);
    const perfilOk = await casos.crearPerfil("Eurovent", "Natural", "250");
    expect(perfilOk.ok).toBe(true);
    if (perfilOk.ok) {
      expect(perfilOk.valor).toMatchObject({
        categoria: "perfil",
        linea: "Eurovent",
        acabado: "Natural",
        precioUnitario: 250,
      });
    }
    expect(gateway.crearPerfil).toHaveBeenCalledWith({
      linea: "Eurovent",
      acabado: "Natural",
      precioUnitario: 250,
    });

    expect((await casos.actualizarPrecio("vidrio", "claro_6mm", "0")).ok).toBe(false);
    expect(gateway.actualizar).not.toHaveBeenCalled();
    expect((await casos.actualizarPrecio("vidrio", "claro_6mm", "$1,250.5")).ok).toBe(true);
    expect(gateway.actualizar).toHaveBeenCalledWith("vidrio", "claro_6mm", {
      precioUnitario: 1250.5,
    });

    expect((await casos.cambiarActivo("vidrio", "claro_6mm", false)).ok).toBe(true);
    expect(gateway.actualizar).toHaveBeenLastCalledWith("vidrio", "claro_6mm", { activo: false });

    expect((await casos.borrarMaterial("vidrio", "claro_6mm")).ok).toBe(true);
    expect(gateway.borrar).toHaveBeenCalledWith("vidrio", "claro_6mm");

    expect((await casos.aplicarAjusteMasivo("perfil", "0", "uuid-1")).ok).toBe(false);
    expect(gateway.aplicarAjusteMasivo).not.toHaveBeenCalled();
    const ajuste = await casos.aplicarAjusteMasivo("perfil", "+8", "uuid-1");
    expect(ajuste).toEqual(exito({ categoria: "perfil", porcentaje: 8, actualizados: 5 }));
    expect(gateway.aplicarAjusteMasivo).toHaveBeenCalledWith({
      categoria: "perfil",
      porcentaje: 8,
      idempotencyKey: "uuid-1",
    });

    expect((await casos.obtenerPersonal()).ok).toBe(true);
  });
});
