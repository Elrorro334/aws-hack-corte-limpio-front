import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";
import { LONGITUD_MAXIMA_DESCRIPCION } from "../domain/reglas";
import { FormularioDescripcion } from "./FormularioDescripcion";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

function crearCotizacion(): Cotizacion {
  return {
    id: "01JFA1234567890ABCDEFGHJKM",
    estado: "borrador",
    cliente: null,
    descripcion: "2 ventanas",
    partidas: [],
    totales: { subtotal: 1000, ivaTasa: 0.16, iva: 160, total: 1160, moneda: "MXN" },
    creadaEn: "2026-12-12T10:00:00Z",
    actualizadaEn: null,
  };
}

function crearCasosFalsos(overrides?: Partial<CasosUsoCotizaciones>): CasosUsoCotizaciones {
  return {
    generarBorrador: vi.fn(async () => exito(crearCotizacion())),
    obtenerCotizacion: vi.fn(async () => exito(crearCotizacion())),
    actualizarPartidas: vi.fn(async () => exito(crearCotizacion())),
    obtenerCatalogo: vi.fn(async () => exito([])),
    ...overrides,
  };
}

describe("FormularioDescripcion (/cotizar)", () => {
  it("CA_001_01_GeneraBorradorMuestraIndicadorYNavegaACotizacion", async () => {
    pushMock.mockReset();
    const user = userEvent.setup();

    let resolver!: (val: ReturnType<typeof exito<Cotizacion>>) => void;
    const generarBorrador = vi.fn(
      () =>
        new Promise<ReturnType<typeof exito<Cotizacion>>>((res) => {
          resolver = res;
        }),
    );
    const casos = crearCasosFalsos({ generarBorrador });

    render(<FormularioDescripcion casosUso={casos} />);

    await user.click(screen.getByRole("button", { name: "Ventanas completas" }));
    await user.type(screen.getByLabelText("Cliente"), "Sra. López");

    const boton = screen.getByRole("button", { name: "Generar cotización" });
    await user.click(boton);

    expect(screen.getByRole("status")).toHaveTextContent("Interpretando trabajo");
    expect(boton).toBeDisabled();

    resolver(exito(crearCotizacion()));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/cotizaciones/01JFA1234567890ABCDEFGHJKM");
    });
  });

  it("CA_001_10_ValidaDescripcionVaciaYExcedidaDe2000Caracteres", async () => {
    const user = userEvent.setup();
    const casos = crearCasosFalsos();

    render(<FormularioDescripcion casosUso={casos} />);

    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Describe el trabajo");
    expect(casos.generarBorrador).not.toHaveBeenCalled();

    const textarea = screen.getByLabelText("Descripción del trabajo");
    await user.click(textarea);
    await user.paste("a".repeat(LONGITUD_MAXIMA_DESCRIPCION + 1));

    expect(screen.getByRole("alert")).toHaveTextContent("2000");
    expect(screen.getByRole("button", { name: "Generar cotización" })).toBeDisabled();
  });

  it("CA_001_06_Ante503ConservaTextoYReintentaConMismaClaveIdempotencia", async () => {
    pushMock.mockReset();
    const user = userEvent.setup();
    const claves: string[] = [];

    const generarBorrador = vi.fn(async (entrada: { idempotencyKey: string }) => {
      claves.push(entrada.idempotencyKey);
      if (claves.length === 1) {
        return fallo({
          codigo: "COPILOTO_NO_DISPONIBLE",
          mensaje: "El copiloto no está disponible en este momento.",
          solicitudId: "req-503",
        });
      }
      return exito(crearCotizacion());
    });

    const casos = crearCasosFalsos({ generarBorrador });
    render(<FormularioDescripcion casosUso={casos} />);

    const textarea = screen.getByLabelText("Descripción del trabajo");
    await user.type(textarea, "1 ventana fija");
    await user.click(screen.getByRole("button", { name: "Generar cotización" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("El copiloto no está disponible");
    expect(textarea).toHaveValue("1 ventana fija");

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/cotizaciones/01JFA1234567890ABCDEFGHJKM");
    });

    expect(claves).toHaveLength(2);
    expect(claves[0]).toBe(claves[1]);
  });

  it("maneja400_422_429ConRetryAfterYRedireccion401", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { origin: "http://localhost:3000", assign: assignMock },
    });

    const generarBorrador = vi
      .fn()
      .mockResolvedValueOnce(
        fallo({ codigo: "DESCRIPCION_INVALIDA", mensaje: "Error de validación del API." }),
      )
      .mockResolvedValueOnce(
        fallo({ codigo: "CONTENIDO_NO_PERMITIDO", mensaje: "Contenido bloqueado." }),
      )
      .mockResolvedValueOnce(
        fallo({
          codigo: "LIMITE_EXCEDIDO",
          mensaje: "Demasiadas solicitudes.",
          reintentarEnSegundos: 5,
        }),
      )
      .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión." }));

    const casos = crearCasosFalsos({ generarBorrador });
    render(<FormularioDescripcion casosUso={casos} />);

    const textarea = screen.getByLabelText("Descripción del trabajo");
    await user.type(textarea, "ventana");

    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Error de validación del API.");

    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Contenido bloqueado.");
    expect(textarea).toHaveValue("ventana");

    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("5 segundos");
    expect(screen.getByRole("button", { name: "Generar cotización" })).toBeDisabled();
  });

  it("ante401_RedirigeALoginConservandoFlujo", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { origin: "http://localhost:3000", assign: assignMock },
    });

    const casos401 = crearCasosFalsos({
      generarBorrador: vi.fn(async () =>
        fallo({ codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión." }),
      ),
    });
    render(<FormularioDescripcion casosUso={casos401} />);
    await user.type(screen.getByLabelText("Descripción del trabajo"), "otra");
    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/api/auth/login?returnTo=/cotizar");
    });
  });
});
