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
    expect(nombreMes("2026-01")).toBe("enero");
    expect(nombreMes("2026-06")).toBe("junio");
    expect(nombreMes("2026-12")).toBe("diciembre");
    expect(nombreMes("2026-13")).toBe("2026-13");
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
    expect(esFechaIsoValida("13-12-2026")).toBe(false);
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

    // desde futuro o fecha inválida
    expect(validarFiltros({ desde: "2026-12-14" }, ahora).ok).toBe(false);
    expect(validarFiltros({ desde: "2026-02-30" }, ahora).ok).toBe(false);
    expect(validarFiltros({ hasta: "2026-02-30" }, ahora).ok).toBe(false);

    // q demasiado corto, demasiado largo o con caracteres de control
    expect(validarFiltros({ q: "a" }, ahora).ok).toBe(false);
    expect(validarFiltros({ q: "a".repeat(81) }, ahora).ok).toBe(false);
    expect(validarFiltros({ q: "hola\nmundo" }, ahora).ok).toBe(false);
    expect(validarFiltros({ q: "   " }, ahora)).toEqual({ ok: true, valor: {} });
  });

  it("tieneFiltrosActivos_DetectaQEstadoYFechas", () => {
    expect(tieneFiltrosActivos({})).toBe(false);
    expect(tieneFiltrosActivos({ estado: "todas", q: " " })).toBe(false);
    expect(tieneFiltrosActivos({ q: "ma" })).toBe(true);
    expect(tieneFiltrosActivos({ estado: "completas" })).toBe(true);
    expect(tieneFiltrosActivos({ desde: "2026-12-01" })).toBe(true);
    expect(tieneFiltrosActivos({ hasta: "2026-12-13" })).toBe(true);
  });
});
