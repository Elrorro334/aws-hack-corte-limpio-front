import { describe, expect, it } from "vitest";
import {
  MAX_DIAS_RANGO,
  esFechaIsoValida,
  fechaHoyCdmx,
  nombreMes,
  rangoAtajo,
  textoContador,
  tieneFiltrosActivos,
  validarFiltros,
} from "./filtros";

describe("cotizaciones/domain/filtros (T-002)", () => {
  it("fechaHoyCdmx_RespetaZonaHorariaAmericaMexicoCityEnCambioDeDiaUtc", () => {
    // 2026-12-14T03:00:00Z son las 21:00 del 13 de diciembre en CDMX (UTC-6)
    expect(fechaHoyCdmx(new Date("2026-12-14T03:00:00Z"))).toBe("2026-12-13");
    // 2026-01-01T05:59:59Z todavía es 31 de diciembre de 2025 en CDMX
    expect(fechaHoyCdmx(new Date("2026-01-01T05:59:59Z"))).toBe("2025-12-31");
  });

  it("rangoAtajo_CalculaEsteMesMesPasadoEnEneroYUltimos90DiasConFechaFijaCdmx", () => {
    const diciembre = new Date("2026-12-14T03:00:00Z"); // 2026-12-13 en CDMX
    expect(rangoAtajo("este_mes", diciembre)).toEqual({
      desde: "2026-12-01",
      hasta: "2026-12-13",
    });
    expect(rangoAtajo("mes_pasado", diciembre)).toEqual({
      desde: "2026-11-01",
      hasta: "2026-11-30",
    });
    expect(rangoAtajo("ultimos_90_dias", diciembre)).toEqual({
      desde: "2026-09-15",
      hasta: "2026-12-13",
    });

    // Mes pasado cuando estamos en enero debe cruzar a diciembre del año anterior
    const enero = new Date("2026-01-15T18:00:00Z"); // 2026-01-15 en CDMX
    expect(rangoAtajo("mes_pasado", enero)).toEqual({
      desde: "2025-12-01",
      hasta: "2025-12-31",
    });

    // Mes pasado en marzo de año bisiesto (2024) termina en 29 de febrero
    const marzoBisiesto = new Date("2024-03-10T18:00:00Z");
    expect(rangoAtajo("mes_pasado", marzoBisiesto)).toEqual({
      desde: "2024-02-01",
      hasta: "2024-02-29",
    });
  });

  it("nombreMes_DevuelveMesEnEspanolDesdePeriodoYYYYMM", () => {
    const esperados = [
      ["2026-01", "enero"],
      ["2026-02", "febrero"],
      ["2026-03", "marzo"],
      ["2026-04", "abril"],
      ["2026-05", "mayo"],
      ["2026-06", "junio"],
      ["2026-07", "julio"],
      ["2026-08", "agosto"],
      ["2026-09", "septiembre"],
      ["2026-10", "octubre"],
      ["2026-11", "noviembre"],
      ["2026-12", "diciembre"],
    ] as const;
    for (const [periodo, mes] of esperados) {
      expect(nombreMes(periodo)).toBe(mes);
    }
    expect(nombreMes("2026-00")).toBe("2026-00");
    expect(nombreMes("2026-13")).toBe("2026-13");
    expect(nombreMes("x2026-01")).toBe("x2026-01");
    expect(nombreMes("2026-01x")).toBe("2026-01x");
    expect(nombreMes("invalido")).toBe("invalido");
  });

  it("textoContador_AplicaPrefijoMasDeSoloCuandoNoEsCompleto", () => {
    expect(textoContador(12, true)).toBe("12");
    expect(textoContador(0, true)).toBe("0");
    expect(textoContador(12, false)).toBe("Más de 12");
    expect(textoContador(3, false)).toBe("Más de 3");
  });

  it("esFechaIsoValida_RechazaFechasInexistentes", () => {
    expect(esFechaIsoValida("2026-12-13")).toBe(true);
    expect(esFechaIsoValida("2024-02-29")).toBe(true);
    expect(esFechaIsoValida("2026-02-29")).toBe(false);
    expect(esFechaIsoValida("2026-04-31")).toBe(false);
    expect(esFechaIsoValida("2026-13-01")).toBe(false);
    expect(esFechaIsoValida("2026-00-01")).toBe(false);
    expect(esFechaIsoValida("13-12-2026")).toBe(false);
    expect(esFechaIsoValida("x2026-12-13")).toBe(false);
    expect(esFechaIsoValida("2026-12-13x")).toBe(false);
  });

  it("validarFiltros_AceptaValidosYRechazaRangoInvalidoMasDe366DiasHastaFuturoYQInvalido", () => {
    const ahora = new Date("2026-12-14T03:00:00Z"); // hoy CDMX = 2026-12-13
    expect(MAX_DIAS_RANGO).toBe(366);

    const valido = validarFiltros(
      { q: "  martinez  ", estado: "por_completar", desde: "2026-12-01", hasta: "2026-12-13" },
      ahora,
    );
    expect(valido).toEqual({
      ok: true,
      valor: { q: "martinez", estado: "por_completar", desde: "2026-12-01", hasta: "2026-12-13" },
    });

    // Exactamente 366 días de diferencia es válido
    const exacto366 = validarFiltros({ desde: "2025-12-12", hasta: "2026-12-13" }, ahora);
    expect(exacto366.ok).toBe(true);

    // 367 días de diferencia se rechaza
    const excedido367 = validarFiltros({ desde: "2025-12-11", hasta: "2026-12-13" }, ahora);
    expect(excedido367).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El rango de fechas no puede superar 366 días.",
      },
    });

    // desde posterior a hasta
    const invertido = validarFiltros({ desde: "2026-12-13", hasta: "2026-12-01" }, ahora);
    expect(invertido).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha inicial no puede ser posterior a la final.",
      },
    });

    // hasta futuro (2026-12-14 cuando en CDMX es 2026-12-13)
    const futuro = validarFiltros({ hasta: "2026-12-14" }, ahora);
    expect(futuro).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha final no puede ser posterior a hoy.",
      },
    });

    // desde futuro o fecha inválida y mensajes exactos
    expect(validarFiltros({ desde: "2026-12-14" }, ahora)).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha inicial no puede ser posterior a hoy.",
      },
    });
    expect(validarFiltros({ desde: "2026-02-30" }, ahora)).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha inicial no es válida.",
      },
    });
    expect(validarFiltros({ hasta: "2026-02-30" }, ahora)).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La fecha final no es válida.",
      },
    });

    // mismo día es válido; solo desde o solo hasta es válido; cadenas vacías se ignoran
    expect(validarFiltros({ desde: "2026-12-13", hasta: "2026-12-13" }, ahora)).toEqual({
      ok: true,
      valor: { desde: "2026-12-13", hasta: "2026-12-13" },
    });
    expect(validarFiltros({ desde: "2026-12-13" }, ahora)).toEqual({
      ok: true,
      valor: { desde: "2026-12-13" },
    });
    expect(validarFiltros({ hasta: "2026-12-13" }, ahora)).toEqual({
      ok: true,
      valor: { hasta: "2026-12-13" },
    });
    expect(validarFiltros({ desde: "", hasta: "", archivadas: true }, ahora)).toEqual({
      ok: true,
      valor: { archivadas: true },
    });
    expect(validarFiltros({ archivadas: false }, ahora)).toEqual({
      ok: true,
      valor: { archivadas: false },
    });

    // q fronteras exactas (2, 80, 1, 81) y caracteres de control (0x1f, 0x7f, 0x20, 0x7e)
    expect(validarFiltros({ q: "ab" }, ahora)).toEqual({ ok: true, valor: { q: "ab" } });
    expect(validarFiltros({ q: "a".repeat(80) }, ahora)).toEqual({
      ok: true,
      valor: { q: "a".repeat(80) },
    });
    expect(validarFiltros({ q: "a b~" }, ahora)).toEqual({ ok: true, valor: { q: "a b~" } });
    expect(validarFiltros({ q: "a" }, ahora)).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El texto de búsqueda debe tener entre 2 y 80 caracteres.",
      },
    });
    expect(validarFiltros({ q: "a".repeat(81) }, ahora)).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El texto de búsqueda debe tener entre 2 y 80 caracteres.",
      },
    });
    expect(validarFiltros({ q: "hola\u001fmundo" }, ahora)).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El texto de búsqueda contiene caracteres no permitidos.",
      },
    });
    expect(validarFiltros({ q: "hola\u007fmundo" }, ahora)).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El texto de búsqueda contiene caracteres no permitidos.",
      },
    });
    expect(validarFiltros({ q: "   " }, ahora)).toEqual({ ok: true, valor: {} });
  });

  it("tieneFiltrosActivos_DetectaQEstadoYFechas", () => {
    expect(tieneFiltrosActivos({})).toBe(false);
    expect(tieneFiltrosActivos({ estado: "todas", q: "   " })).toBe(false);
    expect(tieneFiltrosActivos({ q: " a " })).toBe(false);
    expect(tieneFiltrosActivos({ q: "ma" })).toBe(true);
    expect(tieneFiltrosActivos({ estado: "completas" })).toBe(true);
    expect(tieneFiltrosActivos({ desde: "2026-12-01" })).toBe(true);
    expect(tieneFiltrosActivos({ hasta: "2026-12-13" })).toBe(true);
  });
});
