import { describe, expect, it } from "vitest";
import {
  PLANTILLA_MENSAJE_DEFECTO,
  VIGENCIA_DIAS_DEFECTO,
  agregarParametroCompartir,
  construirVistaPreviaPlantilla,
  normalizarTelefonoTaller,
  sanitizarVolverCotizacion,
  validarPerfilEntrada,
  validarPlantillaPerfil,
} from "./reglas";

describe("perfil/domain/reglas (T-004)", () => {
  it("validaPerfilEntradaCompletoYNormalizaTelefono", () => {
    const res = validarPerfilEntrada({
      nombreTaller: "  Vidriería del Sur  ",
      telefono: "+52 (55) 1234-5678",
      correo: " contacto@taller.mx ",
      ciudad: " Monterrey ",
      vigenciaDias: 30,
      condiciones: " 50 % anticipo ",
      plantillaMensaje: PLANTILLA_MENSAJE_DEFECTO,
    });
    expect(res).toEqual({
      ok: true,
      valor: {
        nombreTaller: "Vidriería del Sur",
        telefono: "5512345678",
        correo: "contacto@taller.mx",
        ciudad: "Monterrey",
        vigenciaDias: 30,
        condiciones: "50 % anticipo",
        plantillaMensaje: PLANTILLA_MENSAJE_DEFECTO,
      },
    });

    const minimo = validarPerfilEntrada({ nombreTaller: "AB" });
    expect(minimo).toEqual({
      ok: true,
      valor: {
        nombreTaller: "AB",
        vigenciaDias: VIGENCIA_DIAS_DEFECTO,
      },
    });
  });

  it("rechazaCamposInvalidosEnPerfilEntrada", () => {
    expect(validarPerfilEntrada({ nombreTaller: "A" }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "A".repeat(81) }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", telefono: "12345" }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", correo: "invalido" }).ok).toBe(false);
    expect(
      validarPerfilEntrada({ nombreTaller: "Taller", correo: `${"a".repeat(116)}@b.mx` }).ok,
    ).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", ciudad: "X".repeat(61) }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 0 }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 91 }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 15.5 }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", condiciones: "C".repeat(601) }).ok).toBe(
      false,
    );
    expect(
      validarPerfilEntrada({ nombreTaller: "Taller", plantillaMensaje: "Sin enlace" }).ok,
    ).toBe(false);
  });

  it("validaPlantillaNormalizaTelefonoYConstruyeVistaPrevia", () => {
    expect(normalizarTelefonoTaller("55-1234-5678")).toEqual({ ok: true, valor: "5512345678" });
    expect(normalizarTelefonoTaller("511234567890").ok).toBe(false);

    expect(validarPlantillaPerfil("Hola {cliente} {enlace}").ok).toBe(true);
    expect(validarPlantillaPerfil("").ok).toBe(false);
    expect(validarPlantillaPerfil(`${"x".repeat(593)}{enlace}`).ok).toBe(false);
    expect(validarPlantillaPerfil("Sin link").ok).toBe(false);
    expect(validarPlantillaPerfil("Mal {otro} {enlace}").ok).toBe(false);

    const preview = construirVistaPreviaPlantilla(
      "{cliente} | {folio} | {taller} | {total} | {enlace}",
      "Mi Taller",
    );
    expect(preview).toContain("Sra. María López");
    expect(preview).toContain("CL-01ABCDEF");
    expect(preview).toContain("Mi Taller");
    expect(preview).toContain("$4,850.00");
    expect(preview).toContain("https://cortelimpio.mx/c/ejemplo-cotizacion");

    expect(construirVistaPreviaPlantilla("{taller}", "   ")).toBe("Aluminios del Centro");
  });

  it("sanitizarVolverCotizacionYAgregarParametroCompartir", () => {
    expect(sanitizarVolverCotizacion("/cotizaciones/01ABC")).toBe("/cotizaciones/01ABC");
    expect(sanitizarVolverCotizacion("https://evil.com")).toBeNull();
    expect(sanitizarVolverCotizacion("//evil.com/cotizaciones/1")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/../salir")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/01\n")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/01\\x")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/01\u007f")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizar")).toBeNull();
    expect(sanitizarVolverCotizacion(null)).toBeNull();

    expect(agregarParametroCompartir("/cotizaciones/01ABC")).toBe(
      "/cotizaciones/01ABC?compartir=1",
    );
    expect(agregarParametroCompartir("/cotizaciones/01ABC?vista=1")).toBe(
      "/cotizaciones/01ABC?vista=1&compartir=1",
    );
  });
});
