import { describe, expect, it } from "vitest";
import { formatearMxn } from "@/shared/core/moneda";
import type { MaterialPersonal } from "./modelos";
import {
  CLAVE_MATERIAL_RE,
  MAX_MATERIALES_PROPIOS,
  NOMBRE_MATERIAL_RE,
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
    expect(interpretarPrecio(" $1,250.50 ")).toEqual({ ok: true, valor: 1250.5 });
    expect(interpretarPrecio("1250,5")).toEqual({ ok: true, valor: 1250.5 });
    expect(interpretarPrecio(" 1250,50 ")).toEqual({ ok: true, valor: 1250.5 });
    expect(interpretarPrecio("$ 1,234.56")).toEqual({ ok: true, valor: 1234.56 });
    expect(interpretarPrecio("0.01")).toEqual({ ok: true, valor: 0.01 });
    expect(interpretarPrecio("999999.99")).toEqual({ ok: true, valor: 999999.99 });
    expect(interpretarPrecio("999,999.99")).toEqual({ ok: true, valor: 999999.99 });
    expect(interpretarPrecio("350")).toEqual({ ok: true, valor: 350 });
    expect(interpretarPrecio(" 350 ")).toEqual({ ok: true, valor: 350 });

    // Vacíos -> mensaje específico de vacío
    for (const vacio of ["", "   ", "$", " $ "]) {
      const res = interpretarPrecio(vacio);
      expect(res).toEqual({
        ok: false,
        error: {
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "Escribe un precio entre 0.01 y 999,999.99.",
        },
      });
    }

    // Formato inválido -> mensaje específico de formato
    const formatoInvalido = [
      "-5",
      "999999.999",
      "10.001",
      "10,001",
      "1.250,50",
      "1,25.50",
      "1,234,56",
      "1,234,56.50",
      "1,250.50.10",
      "1,250.500",
      "1234,567.00",
      "a1,250.50",
      "1a,250.50",
      "1,a234.50",
      "1,234a.50",
      "1,2345.50",
      "a12,50",
      "12a,50",
      "a12.50",
      "12a.50",
      "100$50",
      "abc",
      "$abc",
      "12.3.4",
      "12,3,4",
      ",50",
      ".50",
    ];
    for (const texto of formatoInvalido) {
      expect(interpretarPrecio(texto), `Debió rechazar formato "${texto}"`).toEqual({
        ok: false,
        error: {
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "Escribe un precio válido de hasta 2 decimales (ej. 1250.50).",
        },
      });
    }

    // Fuera de rango -> mensaje específico de rango
    for (const fueraRango of ["0", "0.00", "1000000", "1,000,000.00"]) {
      expect(interpretarPrecio(fueraRango), `Debió rechazar rango "${fueraRango}"`).toEqual({
        ok: false,
        error: {
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "El precio debe estar entre 0.01 y 999,999.99.",
        },
      });
    }
  });

  it("validarPorcentaje_AceptaMenos50AMas100DistintoDeCero", () => {
    expect(validarPorcentaje("8")).toEqual({ ok: true, valor: 8 });
    expect(validarPorcentaje("+8.5")).toEqual({ ok: true, valor: 8.5 });
    expect(validarPorcentaje(" +8,25 % ")).toEqual({ ok: true, valor: 8.25 });
    expect(validarPorcentaje("+8,25%")).toEqual({ ok: true, valor: 8.25 });
    expect(validarPorcentaje("-50")).toEqual({ ok: true, valor: -50 });
    expect(validarPorcentaje("100")).toEqual({ ok: true, valor: 100 });
    expect(validarPorcentaje(-12.5)).toEqual({ ok: true, valor: -12.5 });

    for (const formatoMalo of ["", "8.123", "abc", "8%5", "8+5", "10.2.3"]) {
      expect(validarPorcentaje(formatoMalo), `Formato malo "${formatoMalo}"`).toEqual({
        ok: false,
        error: {
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "Escribe un porcentaje entre -50 y +100 (hasta 2 decimales).",
        },
      });
    }

    for (const fueraRango of ["0", "0.00", "-0", "-50.01", "100.01", 0, -51, 101]) {
      expect(validarPorcentaje(fueraRango), `Rango malo "${String(fueraRango)}"`).toEqual({
        ok: false,
        error: {
          codigo: "PARAMETROS_INVALIDOS",
          mensaje: "El porcentaje debe estar entre -50 % y +100 % y ser distinto de 0.",
        },
      });
    }
  });

  it("validarNombreMaterialYExpresionesRegulares_AplicanLimitesYAnclas", () => {
    expect(validarNombreMaterial("  Vidrio templado 10mm (claro) ", 2, 60, "nombre")).toEqual({
      ok: true,
      valor: "Vidrio templado 10mm (claro)",
    });
    expect(validarNombreMaterial("ab", 2, 60, "nombre")).toEqual({ ok: true, valor: "ab" });
    expect(validarNombreMaterial("a".repeat(60), 2, 60, "nombre")).toEqual({
      ok: true,
      valor: "a".repeat(60),
    });
    expect(validarNombreMaterial("A", 1, 40, "línea")).toEqual({ ok: true, valor: "A" });
    expect(validarNombreMaterial("a".repeat(40), 1, 40, "acabado")).toEqual({
      ok: true,
      valor: "a".repeat(40),
    });

    expect(validarNombreMaterial("a", 2, 60, "nombre")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El campo nombre debe tener entre 2 y 60 caracteres.",
      },
    });
    expect(validarNombreMaterial("a".repeat(61), 2, 60, "nombre")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El campo nombre debe tener entre 2 y 60 caracteres.",
      },
    });
    expect(validarNombreMaterial("<script>Claro", 2, 60, "nombre")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El campo nombre contiene caracteres no permitidos.",
      },
    });
    expect(validarNombreMaterial("Claro<script>", 2, 60, "nombre")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El campo nombre contiene caracteres no permitidos.",
      },
    });
    expect(validarNombreMaterial("", 1, 40, "línea").ok).toBe(false);
    expect(validarNombreMaterial("a".repeat(41), 1, 40, "acabado").ok).toBe(false);

    // Anclas y límites exactos de regex exportados
    expect(NOMBRE_MATERIAL_RE.test("!Valido")).toBe(false);
    expect(NOMBRE_MATERIAL_RE.test("Valido!")).toBe(false);
    expect(CLAVE_MATERIAL_RE.test("claro_6mm")).toBe(true);
    expect(CLAVE_MATERIAL_RE.test("a".repeat(80))).toBe(true);
    expect(CLAVE_MATERIAL_RE.test("a".repeat(81))).toBe(false);
    expect(CLAVE_MATERIAL_RE.test("CLARO_6mm")).toBe(false);
    expect(CLAVE_MATERIAL_RE.test("claro_6mm!")).toBe(false);
    expect(CLAVE_MATERIAL_RE.test("!")).toBe(false);
  });

  it("agruparPorLinea_AgrupaPerfilesBaseYPropiosOrdenaYResuelveCasosBorde", () => {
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
      crearPerfil({ clave: "linea_3_negro", nombre: "Línea 3 negro", origen: "ajustado", precioBase: 220, precioUnitario: 250 }),
      crearPerfil({ clave: "linea__2_natural", nombre: "Línea 2 natural", precioUnitario: 180 }),
      crearPerfil({ clave: "linea__2_blanco", nombre: "Línea 2 blanco", precioUnitario: 195 }),
      crearPerfil({ clave: "serie_linea_blanco", nombre: "Serie línea blanco", precioUnitario: 170 }),
      crearPerfil({ clave: "euro_doble_natural", nombre: "Euro doble natural", precioUnitario: 210 }),
      crearPerfil({
        clave: "eurovent_35_natural",
        nombre: "Eurovent 35 natural",
        origen: "base",
        linea: "  Eurovent 35  ",
        acabado: "  Natural  ",
        precioUnitario: 310,
      }),
      crearPerfil({
        clave: "eurovent_35_negro",
        nombre: "Eurovent 35 negro",
        origen: "propio",
        linea: "eurovent 35",
        acabado: undefined,
        precioUnitario: 340,
      }),
      crearPerfil({
        clave: "sin_guion",
        nombre: "Perfil sin guion",
        linea: "   ",
        origen: "base",
        precioUnitario: 150,
      }),
      crearPerfil({ clave: "singuion", nombre: "Único", origen: "base", precioUnitario: 150 }),
      crearPerfil({ clave: "_inicio", nombre: "Guion inicio", origen: "base", precioUnitario: 150 }),
      crearPerfil({ clave: "final_", nombre: "Guion final", origen: "base", precioUnitario: 150 }),
    ];

    const grupos = agruparPorLinea(materiales);
    // Orden alfabético español de líneas
    expect(grupos.map((g) => g.nombreLinea)).toEqual([
      "Euro doble",
      "Eurovent 35",
      "Guion final",
      "Guion inicio",
      "Línea 2",
      "Línea 3",
      "Serie línea",
      "Sin",
      "Único",
    ]);

    const eurovent = grupos.find((g) => g.nombreLinea === "Eurovent 35");
    expect(eurovent).toBeDefined();
    expect(eurovent?.claveLinea).toBe("propia:eurovent 35");
    expect(eurovent?.esPropia).toBe(true);
    expect(eurovent?.acabados.map((a) => a.nombreAcabado)).toEqual([
      "Eurovent 35 negro",
      "Natural",
    ]);

    const linea2 = grupos.find((g) => g.claveLinea === "linea__2");
    expect(linea2?.esPropia).toBe(false);
    expect(linea2?.nombreLinea).toBe("Línea 2");
    expect(linea2?.acabados.map((a) => a.nombreAcabado)).toEqual(["Blanco", "Natural"]);

    expect(grupos.find((g) => g.claveLinea === "serie_linea")?.nombreLinea).toBe("Serie línea");
    expect(grupos.find((g) => g.claveLinea === "euro_doble")?.nombreLinea).toBe("Euro doble");

    expect(grupos.find((g) => g.claveLinea === "singuion")).toMatchObject({
      nombreLinea: "Único",
      acabados: [{ nombreAcabado: "Único" }],
    });
    expect(grupos.find((g) => g.claveLinea === "_inicio")).toMatchObject({
      nombreLinea: "Guion inicio",
      acabados: [{ nombreAcabado: "Guion inicio" }],
    });
    expect(grupos.find((g) => g.claveLinea === "final_")).toMatchObject({
      nombreLinea: "Guion final",
      acabados: [{ nombreAcabado: "Guion final" }],
    });

    expect(formatearMxn(null)).toBe("Pendiente");
    expect(formatearMxn(1250.5)).toBe("$1,250.50");
  });
});
