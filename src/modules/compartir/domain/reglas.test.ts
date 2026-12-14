import { describe, expect, it } from "vitest";
import {
  MAX_LONGITUD_PLANTILLA,
  PLANTILLA_DEFECTO,
  armarMensaje,
  asegurarEnlace,
  esTokenPublicoValido,
  normalizarTelefono,
  pendientesLocales,
  sanitizarVolver,
  textoVigencia,
  urlWhatsapp,
  validarPlantilla,
} from "./reglas";

describe("compartir/domain/reglas (T-003)", () => {
  it("pendientesLocales_RespetaOrdenEstrictoDelContrato", () => {
    const res = pendientesLocales(
      {
        cliente: "   ",
        partidas: [
          { id: "p1", estado: "completa" },
          { id: "p2", estado: "sin_precio" },
          { id: "p3", estado: "incompleta" },
        ],
      },
      false,
    );
    expect(res).toEqual([
      { tipo: "falta_perfil_taller" },
      { tipo: "falta_cliente" },
      { tipo: "partida_incompleta", partidaId: "p3" },
      { tipo: "partida_sin_precio", partidaId: "p2" },
    ]);

    expect(pendientesLocales({ cliente: null, partidas: [] }, true)).toEqual([
      { tipo: "falta_cliente" },
      { tipo: "sin_partidas" },
    ]);

    expect(
      pendientesLocales(
        { cliente: "Sra. López", partidas: [{ id: "p1", estado: "completa" }] },
        true,
      ),
    ).toEqual([]);
  });

  it("validarPlantilla_y_armarMensaje_ManejanMarcadoresRepetidosYLlavesSueltas", () => {
    expect(validarPlantilla(`  ${PLANTILLA_DEFECTO}  `)).toEqual({
      ok: true,
      valor: PLANTILLA_DEFECTO,
    });
    expect(validarPlantilla("Hola {cliente}, ver en {enlace} (nota: { suelta)").ok).toBe(true);

    const sinEnlace = validarPlantilla("Sin enlace");
    expect(sinEnlace).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La plantilla debe incluir el marcador {enlace}.",
      },
    });

    const desconocido = validarPlantilla("Con {desconocido} y {enlace}");
    expect(desconocido).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El marcador {desconocido} no está permitido.",
      },
    });

    expect(validarPlantilla("   ")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: `La plantilla debe tener entre 1 y ${MAX_LONGITUD_PLANTILLA} caracteres.`,
      },
    });
    expect(validarPlantilla(`${"a".repeat(MAX_LONGITUD_PLANTILLA - 8)}{enlace}`).ok).toBe(true);
    expect(validarPlantilla(`${"a".repeat(MAX_LONGITUD_PLANTILLA - 7)}{enlace}`).ok).toBe(false);

    const msg = armarMensaje("Hola {cliente} ({cliente}) - {folio} - {taller} - {total} - {enlace}", {
      cliente: "Sra. López $100",
      folio: "CL-01ABCDEF",
      taller: "Vidriería Norte",
      total: 4500,
      enlace: "https://app.ejemplo.com/c/abc",
    });
    expect(msg).toBe(
      "Hola Sra. López $100 (Sra. López $100) - CL-01ABCDEF - Vidriería Norte - $4,500.00 - https://app.ejemplo.com/c/abc",
    );
  });

  it("asegurarEnlace_urlWhatsapp_y_normalizarTelefono", () => {
    const enlace = "https://app.ejemplo.com/c/1234567890123456789012345678901234567890123";
    expect(asegurarEnlace(`Hola ${enlace}`, enlace)).toEqual({
      mensaje: `Hola ${enlace}`,
      enlaceAgregado: false,
    });
    expect(asegurarEnlace("Hola sin link  ", enlace)).toEqual({
      mensaje: `Hola sin link\n${enlace}`,
      enlaceAgregado: true,
    });
    expect(asegurarEnlace("   ", enlace)).toEqual({
      mensaje: enlace,
      enlaceAgregado: true,
    });

    expect(normalizarTelefono("55 1234 5678")).toEqual({ ok: true, valor: "5512345678" });
    expect(normalizarTelefono("+52 (55) 1234-5678")).toEqual({ ok: true, valor: "5512345678" });
    expect(normalizarTelefono("123456789")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Escribe un número de WhatsApp válido de 10 dígitos (ej. 55 1234 5678).",
      },
    });
    expect(normalizarTelefono("12345678901").ok).toBe(false);
    expect(normalizarTelefono("515512345678").ok).toBe(false);
    expect(normalizarTelefono("5255123456789").ok).toBe(false);

    expect(urlWhatsapp("Cotización 😊 áéí")).toBe(
      `https://wa.me/?text=${encodeURIComponent("Cotización 😊 áéí")}`,
    );
    expect(urlWhatsapp("Hola", "5512345678")).toBe("https://wa.me/525512345678?text=Hola");
  });

  it("sanitizarVolver_esTokenPublicoValido_y_textoVigencia", () => {
    expect(sanitizarVolver(" /cotizaciones/01ABC?a=1#h ")).toBe("/cotizaciones/01ABC?a=1#h");
    expect(sanitizarVolver("https://evil.com")).toBeNull();
    expect(sanitizarVolver("https://evil.com/cotizaciones/1")).toBeNull();
    expect(sanitizarVolver("//evil.com/cotizaciones/1")).toBeNull();
    expect(sanitizarVolver("/cotizaciones/../evil")).toBeNull();
    expect(sanitizarVolver("/cotizaciones/1\\evil")).toBeNull();
    expect(sanitizarVolver("/\t/cotizaciones/1")).toBeNull();
    expect(sanitizarVolver("/cotizaciones/1\u001f")).toBeNull();
    expect(sanitizarVolver("/cotizaciones/1\u007f")).toBeNull();
    expect(sanitizarVolver("/cotizar")).toBeNull();
    expect(sanitizarVolver("/cotizaciones")).toBeNull();
    expect(sanitizarVolver("")).toBeNull();
    expect(sanitizarVolver(null)).toBeNull();
    expect(sanitizarVolver(undefined)).toBeNull();

    expect(esTokenPublicoValido("A".repeat(43))).toBe(true);
    expect(esTokenPublicoValido("A".repeat(42))).toBe(false);
    expect(esTokenPublicoValido("A".repeat(44))).toBe(false);
    expect(esTokenPublicoValido(`${"A".repeat(42)}!`)).toBe(false);

    expect(textoVigencia("2026-12-28")).toBe("28 de diciembre de 2026");
    expect(textoVigencia("2026-01-05")).toBe("5 de enero de 2026");
    expect(textoVigencia("2026-12-28T02:00:00Z")).toBe("27 de diciembre de 2026");
    expect(textoVigencia("2026-12-28T18:00:00Z")).toBe("28 de diciembre de 2026");
    expect(textoVigencia("x2026-12-28")).toBe("x2026-12-28");
    expect(textoVigencia("2026-12-28x")).toBe("2026-12-28x");
    expect(textoVigencia("no-fecha")).toBe("no-fecha");
  });
});
