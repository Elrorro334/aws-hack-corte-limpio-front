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
    const rCorto = validarPerfilEntrada({ nombreTaller: "A" });
    expect(rCorto).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El nombre del taller debe tener entre 2 y 80 caracteres.",
      },
    });
    expect(validarPerfilEntrada({ nombreTaller: "A".repeat(80) }).ok).toBe(true);
    expect(validarPerfilEntrada({ nombreTaller: "A".repeat(81) }).ok).toBe(false);

    const rTel = validarPerfilEntrada({ nombreTaller: "Taller", telefono: "12345" });
    expect(rTel).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Escribe un teléfono válido de 10 dígitos (ej. 55 1234 5678).",
      },
    });
    expect(validarPerfilEntrada({ nombreTaller: "Taller", telefono: "   " })).toEqual({
      ok: true,
      valor: { nombreTaller: "Taller", vigenciaDias: VIGENCIA_DIAS_DEFECTO },
    });

    const rCorreo = validarPerfilEntrada({ nombreTaller: "Taller", correo: "invalido" });
    expect(rCorreo).toEqual({
      ok: false,
      error: { codigo: "PARAMETROS_INVALIDOS", mensaje: "Escribe un correo electrónico válido." },
    });
    expect(validarPerfilEntrada({ nombreTaller: "Taller", correo: "a b@c.mx" }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", correo: "a@b.mx extra" }).ok).toBe(false);
    expect(
      validarPerfilEntrada({ nombreTaller: "Taller", correo: `${"a".repeat(115)}@b.mx` }).ok,
    ).toBe(true);
    expect(
      validarPerfilEntrada({ nombreTaller: "Taller", correo: `${"a".repeat(116)}@b.mx` }).ok,
    ).toBe(false);

    expect(validarPerfilEntrada({ nombreTaller: "Taller", ciudad: "X".repeat(60) }).ok).toBe(true);
    const rCiudad = validarPerfilEntrada({ nombreTaller: "Taller", ciudad: "X".repeat(61) });
    expect(rCiudad).toEqual({
      ok: false,
      error: { codigo: "PARAMETROS_INVALIDOS", mensaje: "La ciudad no puede exceder 60 caracteres." },
    });

    expect(validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 1 }).ok).toBe(true);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 90 }).ok).toBe(true);
    const rVig0 = validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 0 });
    expect(rVig0).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La vigencia debe ser un número entero entre 1 y 90 días.",
      },
    });
    expect(validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 91 }).ok).toBe(false);
    expect(validarPerfilEntrada({ nombreTaller: "Taller", vigenciaDias: 15.5 }).ok).toBe(false);

    expect(validarPerfilEntrada({ nombreTaller: "Taller", condiciones: "C".repeat(600) }).ok).toBe(
      true,
    );
    const rCond = validarPerfilEntrada({ nombreTaller: "Taller", condiciones: "C".repeat(601) });
    expect(rCond).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Las condiciones comerciales no pueden exceder 600 caracteres.",
      },
    });
    expect(
      validarPerfilEntrada({ nombreTaller: "Taller", plantillaMensaje: "Sin enlace" }),
    ).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El mensaje para WhatsApp debe incluir el marcador {enlace}.",
      },
    });

    // Verifica que campos opcionales vacíos no se incluyan como llaves
    const limpio = validarPerfilEntrada({
      nombreTaller: "Taller",
      telefono: "",
      correo: "",
      ciudad: "",
      condiciones: "",
      plantillaMensaje: undefined,
    });
    expect(limpio.ok).toBe(true);
    if (limpio.ok) {
      expect(Object.keys(limpio.valor).sort()).toEqual(["nombreTaller", "vigenciaDias"]);
    }
  });

  it("validaPlantillaNormalizaTelefonoYConstruyeVistaPrevia", () => {
    expect(normalizarTelefonoTaller("55-1234-5678")).toEqual({ ok: true, valor: "5512345678" });
    expect(normalizarTelefonoTaller("511234567890")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Escribe un teléfono válido de 10 dígitos (ej. 55 1234 5678).",
      },
    });
    expect(normalizarTelefonoTaller("521234567890")).toEqual({ ok: true, valor: "1234567890" });

    expect(validarPlantillaPerfil("  Hola {cliente} {enlace}  ")).toEqual({
      ok: true,
      valor: "Hola {cliente} {enlace}",
    });
    expect(validarPlantillaPerfil("   ")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El mensaje para WhatsApp debe tener entre 1 y 600 caracteres.",
      },
    });
    expect(validarPlantillaPerfil(`${"x".repeat(592)}{enlace}`).ok).toBe(true);
    expect(validarPlantillaPerfil(`${"x".repeat(593)}{enlace}`).ok).toBe(false);
    expect(validarPlantillaPerfil("Sin link")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El mensaje para WhatsApp debe incluir el marcador {enlace}.",
      },
    });
    expect(validarPlantillaPerfil("Mal {otro} {enlace}")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El marcador {otro} no está permitido.",
      },
    });

    const mensajeControl = "El mensaje para WhatsApp no puede tener saltos de línea ni caracteres de control.";
    for (const caracter of ["\n", "\r", "\t", "\u0000", "\u007f", "\u0085", "\u2028", "\u2029", "\u200e", "\u202a", "\u2066"]) {
      expect(validarPlantillaPerfil(`Hola${caracter}{enlace}`)).toEqual({
        ok: false,
        error: { codigo: "PARAMETROS_INVALIDOS", mensaje: mensajeControl },
      });
    }
    expect(validarPlantillaPerfil("Hola\n{enlace}").ok).toBe(false);
    expect(validarPlantillaPerfil("\n Hola {enlace} \n")).toEqual({ ok: true, valor: "Hola {enlace}" });
    expect(PLANTILLA_MENSAJE_DEFECTO).not.toMatch(/[\u0000-\u001f]/);
    expect(validarPlantillaPerfil(PLANTILLA_MENSAJE_DEFECTO).ok).toBe(true);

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
    expect(construirVistaPreviaPlantilla("{taller}", undefined)).toBe("Aluminios del Centro");
  });

  it("validarPerfilEntrada_rechazaCaracteresDeControlComoElBackend", () => {
    const base = { nombreTaller: "AluVil" };
    expect(validarPerfilEntrada({ ...base, condiciones: "50 % anticipo\nEntrega en 8 días" })).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Las condiciones comerciales no pueden tener saltos de línea ni caracteres de control.",
      },
    });
    expect(validarPerfilEntrada({ ...base, ciudad: "Jilotepec\u0000" })).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "La ciudad no puede tener caracteres de control.",
      },
    });
    expect(validarPerfilEntrada({ nombreTaller: "Alu\tVil" })).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El nombre del taller no puede tener caracteres de control.",
      },
    });
    expect(
      validarPerfilEntrada({ ...base, condiciones: "50 % anticipo. Entrega en 8 días.", ciudad: "Jilotepec" }).ok,
    ).toBe(true);
  });

  it("sanitizarVolverCotizacionYAgregarParametroCompartir", () => {
    expect(sanitizarVolverCotizacion("  /cotizaciones/01ABC  ")).toBe("/cotizaciones/01ABC");
    expect(sanitizarVolverCotizacion("https://evil.com")).toBeNull();
    expect(sanitizarVolverCotizacion("//evil.com/cotizaciones/1")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/../salir")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/01\u001f")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/01\n")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/01\\x")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones/01\u007f")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizar")).toBeNull();
    expect(sanitizarVolverCotizacion("/cotizaciones")).toBeNull();
    expect(sanitizarVolverCotizacion(null)).toBeNull();

    expect(agregarParametroCompartir("/cotizaciones/01ABC")).toBe(
      "/cotizaciones/01ABC?compartir=1",
    );
    expect(agregarParametroCompartir("/cotizaciones/01ABC?vista=1")).toBe(
      "/cotizaciones/01ABC?vista=1&compartir=1",
    );
  });
});
