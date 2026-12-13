import { describe, expect, it } from "vitest";
import { construirOpcionesCatalogo, lineaSinAcabado } from "./catalogo";
import type { MaterialCatalogo } from "./modelos";

function material(
  clave: string,
  nombre: string,
  categoria: MaterialCatalogo["categoria"],
): MaterialCatalogo {
  return {
    clave,
    nombre,
    categoria,
    unidad: categoria === "vidrio" ? "m2" : categoria === "perfil" ? "ml" : "pieza",
    precioUnitario: 100,
    moneda: "MXN",
  };
}

const CATALOGO: MaterialCatalogo[] = [
  material("claro_6mm", "Vidrio claro 6 mm", "vidrio"),
  material("claro_4mm", "Vidrio claro 4 mm", "vidrio"),
  material("linea_3_negro", "Perfil línea 3 negro", "perfil"),
  material("linea_2_natural", "Perfil línea 2 natural", "perfil"),
  material("linea_2_blanco", "Perfil línea 2 blanco", "perfil"),
  material("linea_1_3_4_champagne", "Perfil línea 1¾ champagne", "perfil"),
  material("linea_x_oro_rosa", "Línea X oro rosa", "perfil"),
  material("sinseparador", "Perfil raro", "perfil"),
  material("_natural", "Perfil sin línea", "perfil"),
  material("ventana_corrediza", "Mano de obra ventana corrediza", "mano_obra"),
];

describe("domain/catalogo", () => {
  it("construirOpcionesCatalogo_SeparaLineasAcabadosYVidriosOrdenados", () => {
    const opciones = construirOpcionesCatalogo(CATALOGO);

    expect(opciones.lineas).toEqual([
      { valor: "linea_1_3_4", etiqueta: "Línea 1¾" },
      { valor: "linea_2", etiqueta: "Línea 2" },
      { valor: "linea_3", etiqueta: "Línea 3" },
      { valor: "linea_x_oro", etiqueta: "Línea X oro" },
    ]);
    expect(opciones.acabadosPorLinea).toEqual({
      linea_1_3_4: [{ valor: "champagne", etiqueta: "Champagne" }],
      linea_2: [
        { valor: "blanco", etiqueta: "Blanco" },
        { valor: "natural", etiqueta: "Natural" },
      ],
      linea_3: [{ valor: "negro", etiqueta: "Negro" }],
      linea_x_oro: [{ valor: "rosa", etiqueta: "Rosa" }],
    });
    expect(opciones.vidrios).toEqual([
      { valor: "claro_4mm", etiqueta: "Vidrio claro 4 mm" },
      { valor: "claro_6mm", etiqueta: "Vidrio claro 6 mm" },
    ]);
  });

  it("construirOpcionesCatalogo_SinMaterialesDevuelveListasVacias", () => {
    expect(construirOpcionesCatalogo([])).toEqual({ lineas: [], acabadosPorLinea: {}, vidrios: [] });
  });

  it("construirOpcionesCatalogo_UsaLaPrimeraEtiquetaDeCadaLinea", () => {
    const opciones = construirOpcionesCatalogo([
      material("linea_9_natural", "Perfil serie nueve natural", "perfil"),
      material("linea_9_negro", "Perfil otra etiqueta negro", "perfil"),
    ]);
    expect(opciones.lineas).toEqual([{ valor: "linea_9", etiqueta: "Serie nueve" }]);
  });

  it("lineaSinAcabado_QuitaElAcabadoSoloCuandoVienePegado", () => {
    expect(lineaSinAcabado("linea_2_natural", "natural")).toBe("linea_2");
    expect(lineaSinAcabado("linea_2", "natural")).toBe("linea_2");
    expect(lineaSinAcabado("linea_2natural", "natural")).toBe("linea_2natural");
    expect(lineaSinAcabado("linea_2_natural", null)).toBe("linea_2_natural");
    expect(lineaSinAcabado("linea_2_natural", "")).toBe("linea_2_natural");
    expect(lineaSinAcabado(null, "natural")).toBe("");
    expect(lineaSinAcabado("", "natural")).toBe("");
  });
});
