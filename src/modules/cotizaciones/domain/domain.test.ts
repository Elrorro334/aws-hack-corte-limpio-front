import { describe, expect, it } from "vitest";
import { ETIQUETAS_TIPO_PIEZA, TIPOS_PIEZA } from "./modelos";
import {
  LONGITUD_MAXIMA_CLIENTE,
  LONGITUD_MAXIMA_DESCRIPCION,
  formatearMedida,
  formatearMxn,
  formatearPorcentajeIva,
  metrosAMilimetros,
  milimetrosAMetrosTexto,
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
});
