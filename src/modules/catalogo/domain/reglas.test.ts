import { describe, expect, it } from "vitest";
import { formatearMxn } from "@/shared/core/moneda";
import type { MaterialPersonal } from "./modelos";
import {
  MAX_MATERIALES_PROPIOS,
  agruparPorLinea,
  interpretarPrecio,
  validarNombreMaterial,
  validarPorcentaje,
} from "./reglas";

function crearPerfil(parcial: Partial<MaterialPersonal> & Pick<MaterialPersonal, "clave" | "nombre">): MaterialPersonal {
  return {
    categoria: "perfil",
    unidad: "ml",
    precioUnitario: 180,
    moneda: "MXN",
    origen: "base",
    activo: true,
    ...parcial,
  };
}

describe("catalogo/domain/reglas (T-002)", () => {
  it("interpretarPrecio_AceptaFormatosValidosYRechazaInvalidosOAmbiguos", () => {
    expect(MAX_MATERIALES_PROPIOS).toBe(200);

    // Válidos
    expect(interpretarPrecio("$1,250.5")).toEqual({ ok: true, valor: 1250.5 });
    expect(interpretarPrecio("1250,5")).toEqual({ ok: true, valor: 1250.5 });
    expect(interpretarPrecio(" 1250,50 ")).toEqual({ ok: true, valor: 1250.5 });
    expect(interpretarPrecio("$ 1,234.56")).toEqual({ ok: true, valor: 1234.56 });
    expect(interpretarPrecio("0.01")).toEqual({ ok: true, valor: 0.01 });
    expect(interpretarPrecio("999999.99")).toEqual({ ok: true, valor: 999999.99 });
    expect(interpretarPrecio("999,999.99")).toEqual({ ok: true, valor: 999999.99 });
    expect(interpretarPrecio("350")).toEqual({ ok: true, valor: 350 });

    // Inválidos o ambiguos
    const invalidos = [
      "",
      "   ",
      "0",
      "0.00",
      "-5",
      "1000000",
      "999999.999",
      "10.001",
      "10,001",
      "1.250,50",
      "1,25.50",
      "1,234,56",
      "abc",
      "$abc",
      "12.3.4",
      "12,3,4",
    ];
    for (const texto of invalidos) {
      const res = interpretarPrecio(texto);
      expect(res.ok, `Debió rechazar "${texto}"`).toBe(false);
      if (!res.ok) {
        expect(res.error.codigo).toBe("PARAMETROS_INVALIDOS");
      }
    }
  });

  it("validarPorcentaje_AceptaMenos50AMas100DistintoDeCero", () => {
    expect(validarPorcentaje("8")).toEqual({ ok: true, valor: 8 });
    expect(validarPorcentaje("+8.5")).toEqual({ ok: true, valor: 8.5 });
    expect(validarPorcentaje("+8,25%")).toEqual({ ok: true, valor: 8.25 });
    expect(validarPorcentaje("-50")).toEqual({ ok: true, valor: -50 });
    expect(validarPorcentaje("100")).toEqual({ ok: true, valor: 100 });
    expect(validarPorcentaje(-12.5)).toEqual({ ok: true, valor: -12.5 });

    for (const malo of ["", "0", "0.00", "-0", "-50.01", "100.01", "8.123", "abc", 0, -51, 101]) {
      const res = validarPorcentaje(malo);
      expect(res.ok, `Debió rechazar porcentaje "${String(malo)}"`).toBe(false);
      if (!res.ok) {
        expect(res.error.codigo).toBe("PARAMETROS_INVALIDOS");
      }
    }
  });

  it("validarNombreMaterial_AplicaLongitudYCaracteresPermitidos", () => {
    expect(validarNombreMaterial("  Vidrio templado 10mm (claro) ", 2, 60, "nombre")).toEqual({
      ok: true,
      valor: "Vidrio templado 10mm (claro)",
    });
    expect(validarNombreMaterial("Eurovent 35", 1, 40, "línea")).toEqual({
      ok: true,
      valor: "Eurovent 35",
    });

    expect(validarNombreMaterial("a", 2, 60, "nombre").ok).toBe(false);
    expect(validarNombreMaterial("a".repeat(61), 2, 60, "nombre").ok).toBe(false);
    expect(validarNombreMaterial("<script>", 2, 60, "nombre").ok).toBe(false);
    expect(validarNombreMaterial("", 1, 40, "línea").ok).toBe(false);
    expect(validarNombreMaterial("a".repeat(41), 1, 40, "acabado").ok).toBe(false);
  });

  it("agruparPorLinea_AgrupaPerfilesBaseYPropiosEIgnoraOtrasCategorias", () => {
    const materiales: MaterialPersonal[] = [
      {
        clave: "claro_6mm",
        nombre: "Vidrio claro 6 mm",
        categoria: "vidrio",
        unidad: "m2",
        precioUnitario: 350,
        moneda: "MXN",
        origen: "base",
        activo: true,
      },
      crearPerfil({ clave: "linea_2_natural", nombre: "Línea 2 natural", precioUnitario: 180 }),
      crearPerfil({ clave: "linea_2_blanco", nombre: "Línea 2 blanco", precioUnitario: 195 }),
      crearPerfil({
        clave: "linea_3_negro",
        nombre: "Línea 3 negro",
        origen: "ajustado",
        precioBase: 220,
        precioUnitario: 250,
      }),
      crearPerfil({
        clave: "eurovent_35_natural",
        nombre: "Eurovent 35 natural",
        origen: "propio",
        linea: "Eurovent 35",
        acabado: "Natural",
        precioUnitario: 310,
      }),
      crearPerfil({
        clave: "eurovent_35_negro",
        nombre: "Eurovent 35 negro",
        origen: "propio",
        linea: "Eurovent 35",
        acabado: "Negro",
        precioUnitario: 340,
      }),
      crearPerfil({
        clave: "perfil_simple",
        nombre: "Perfil simple",
        origen: "base",
        precioUnitario: 150,
      }),
    ];

    const grupos = agruparPorLinea(materiales);
    expect(grupos).toHaveLength(4);

    const eurovent = grupos.find((g) => g.nombreLinea === "Eurovent 35");
    expect(eurovent).toBeDefined();
    expect(eurovent?.esPropia).toBe(true);
    expect(eurovent?.acabados.map((a) => a.nombreAcabado)).toEqual(["Natural", "Negro"]);

    const linea2 = grupos.find((g) => g.claveLinea === "linea_2");
    expect(linea2).toBeDefined();
    expect(linea2?.esPropia).toBe(false);
    expect(linea2?.nombreLinea).toBe("Línea 2");
    expect(linea2?.acabados.map((a) => a.nombreAcabado)).toEqual(["Blanco", "Natural"]);

    const linea3 = grupos.find((g) => g.claveLinea === "linea_3");
    expect(linea3?.acabados.map((a) => a.nombreAcabado)).toEqual(["Negro"]);

    expect(formatearMxn(null)).toBe("Pendiente");
    expect(formatearMxn(1250.5)).toBe("$1,250.50");
  });
});
