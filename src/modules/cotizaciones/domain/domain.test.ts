import { describe, expect, it } from "vitest";
import { ETIQUETAS_TIPO_PIEZA, TIPOS_PIEZA, type ResumenCotizacion } from "./modelos";
import {
  LONGITUD_MAXIMA_CLIENTE,
  LONGITUD_MAXIMA_DESCRIPCION,
  ZONA_HORARIA_MX,
  formatearFechaAbsoluta,
  formatearFechaRelativa,
  formatearMedida,
  formatearMxn,
  formatearPorcentajeIva,
  metrosAMilimetros,
  milimetrosAMetrosTexto,
  textoPendientes,
  validarCliente,
  validarDescripcion,
} from "./reglas";

describe("cotizaciones/domain", () => {
  it("validarDescripcion_ConTextoValido_RecortaEspacios", () => {
    const res = validarDescripcion("  2 ventanas de 1.50 x 1.20  ");
    expect(res).toEqual({ ok: true, valor: "2 ventanas de 1.50 x 1.20" });
  });

  it("validarDescripcion_VaciaOExcedida_RetornaFallo", () => {
    const vacia = validarDescripcion("   ");
    expect(vacia).toEqual({
      ok: false,
      error: {
        codigo: "DESCRIPCION_INVALIDA",
        mensaje: "Describe el trabajo que deseas cotizar antes de enviar.",
      },
    });

    const exacta = validarDescripcion("a".repeat(LONGITUD_MAXIMA_DESCRIPCION));
    expect(exacta.ok).toBe(true);

    const excedida = validarDescripcion("a".repeat(LONGITUD_MAXIMA_DESCRIPCION + 1));
    expect(excedida).toEqual({
      ok: false,
      error: {
        codigo: "DESCRIPCION_INVALIDA",
        mensaje: "La descripción debe tener como máximo 2000 caracteres.",
      },
    });
  });

  it("validarCliente_OpcionalYLongitudMaxima", () => {
    expect(validarCliente(undefined)).toEqual({ ok: true, valor: undefined });
    expect(validarCliente("   ")).toEqual({ ok: true, valor: undefined });
    expect(validarCliente(" Sra. López ")).toEqual({ ok: true, valor: "Sra. López" });
    expect(validarCliente("x".repeat(LONGITUD_MAXIMA_CLIENTE)).ok).toBe(true);

    const largo = validarCliente("x".repeat(LONGITUD_MAXIMA_CLIENTE + 1));
    expect(largo).toEqual({
      ok: false,
      error: {
        codigo: "DESCRIPCION_INVALIDA",
        mensaje: "El nombre del cliente no puede superar 120 caracteres.",
      },
    });
  });

  it("formatearMedida_ConvierteMilimetrosAMetrosConDosDecimales", () => {
    expect(formatearMedida(1500)).toBe("1.50 m");
    expect(formatearMedida(1205)).toBe("1.21 m");
    expect(formatearMedida(null)).toBe("Sin definir");
    expect(formatearMedida(undefined)).toBe("Sin definir");
    expect(formatearMedida(0)).toBe("Sin definir");
    expect(formatearMedida(-10)).toBe("Sin definir");
  });

  it("conversionEntreMetrosYMilimetros_ManejaVaciosEInvalidos", () => {
    expect(milimetrosAMetrosTexto(1500)).toBe("1.50");
    expect(milimetrosAMetrosTexto(null)).toBe("");
    expect(milimetrosAMetrosTexto(undefined)).toBe("");
    expect(milimetrosAMetrosTexto(0)).toBe("");
    expect(milimetrosAMetrosTexto(-5)).toBe("");

    expect(metrosAMilimetros("1.50")).toBe(1500);
    expect(metrosAMilimetros(" 0.85 ")).toBe(850);
    expect(metrosAMilimetros("0.001")).toBe(1);
    expect(metrosAMilimetros("")).toBeNull();
    expect(metrosAMilimetros("   ")).toBeNull();
    expect(metrosAMilimetros("0")).toBeNull();
    expect(metrosAMilimetros("-2")).toBeNull();
    expect(metrosAMilimetros("abc")).toBeNull();
    expect(metrosAMilimetros("0.0001")).toBeNull();
  });

  it("formatearMxnYPorcentajeIva_FormateanCorrectamente", () => {
    expect(formatearMxn(1160)).toBe("$1,160.00");
    expect(formatearMxn(0)).toBe("$0.00");
    expect(formatearMxn(null)).toBe("Por definir");
    expect(formatearMxn(undefined)).toBe("Por definir");
    expect(formatearMxn(Number.NaN)).toBe("Por definir");
    expect(formatearPorcentajeIva(0.16)).toBe("16%");
  });

  it("modelos_ContienenLosCincoTiposDePieza", () => {
    expect(TIPOS_PIEZA).toHaveLength(5);
    for (const tipo of TIPOS_PIEZA) {
      expect(ETIQUETAS_TIPO_PIEZA[tipo]).toBeTruthy();
    }
  });

  it("formatearFechaRelativa_CubreSegundosMinutosHorasAyerDiasMesesYMasDeUnAnio", () => {
    const ahora = new Date("2026-12-13T18:00:00Z");

    expect(formatearFechaRelativa("2026-12-13T17:59:30Z", ahora)).toBe("Hace un momento");
    expect(formatearFechaRelativa("2026-12-13T18:05:00Z", ahora)).toBe("Hace un momento");
    expect(formatearFechaRelativa("2026-12-13T17:59:00Z", ahora)).toBe("Hace 1 minuto");
    expect(formatearFechaRelativa("2026-12-13T17:45:00Z", ahora)).toBe("Hace 15 minutos");
    expect(formatearFechaRelativa("2026-12-13T17:00:00Z", ahora)).toBe("Hace 1 hora");
    expect(formatearFechaRelativa("2026-12-13T13:00:00Z", ahora)).toBe("Hace 5 horas");
    expect(formatearFechaRelativa("2026-12-12T18:00:00Z", ahora)).toBe("Ayer");
    expect(formatearFechaRelativa("2026-12-12T16:00:00Z", ahora)).toBe("Ayer");
    expect(formatearFechaRelativa("2026-12-08T18:00:00Z", ahora)).toBe("Hace 5 días");
    expect(formatearFechaRelativa("2026-11-13T18:00:00Z", ahora)).toBe("Hace 1 mes");
    expect(formatearFechaRelativa("2026-10-29T18:00:00Z", ahora)).toBe("Hace 1 mes");
    expect(formatearFechaRelativa("2026-09-14T18:00:00Z", ahora)).toBe("Hace 3 meses");

    const exactoUnAnio = formatearFechaRelativa("2025-12-13T18:00:00Z", ahora);
    expect(exactoUnAnio).toContain("2025");
    expect(exactoUnAnio.toLowerCase()).toContain("dic");

    const masDeUnAnio = formatearFechaRelativa("2025-11-01T02:30:00Z", ahora);
    expect(masDeUnAnio).toContain("2025");
    expect(masDeUnAnio).toContain("31");
    expect(masDeUnAnio.toLowerCase()).toContain("oct");
    expect(formatearFechaRelativa("fecha-invalida", ahora)).toBe("");
  });

  it("formatearFechaAbsoluta_UsaZonaAmericaMexicoCity", () => {
    expect(ZONA_HORARIA_MX).toBe("America/Mexico_City");
    // 2026-12-14T02:30:00Z corresponde al 13 dic 2026 20:30 en America/Mexico_City (UTC-6)
    const texto = formatearFechaAbsoluta("2026-12-14T02:30:00Z");
    expect(texto).toContain("13");
    expect(texto.toLowerCase()).toContain("dic");
    expect(texto).toContain("2026");
    expect(texto).toContain("20:30");
    expect(formatearFechaAbsoluta("invalida")).toBe("");
  });

  it("textoPendientes_ManejaCeroUnoYVariasPartidas", () => {
    expect(textoPendientes(0)).toBeNull();
    expect(textoPendientes(-1)).toBeNull();
    expect(textoPendientes(1)).toBe("1 por completar");
    expect(textoPendientes(4)).toBe("4 por completar");
  });

  it("ResumenCotizacion_EstructuraTipada", () => {
    const resumen: ResumenCotizacion = {
      id: "01JF0000000000000000000001",
      cliente: "Sra. López",
      descripcionCorta: "2 ventanas",
      estado: "borrador",
      archivada: false,
      numeroPartidas: 2,
      partidasPendientes: 1,
      total: 3656.32,
      moneda: "MXN",
      creadaEn: "2026-12-13T10:00:00Z",
      actualizadaEn: null,
    };
    expect(resumen.moneda).toBe("MXN");
  });
});
