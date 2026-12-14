import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { esRutaPrivada } from "@/server/seguridad/cookiesConstantes";
import ErrorCatalogo from "./error";
import CargandoCatalogo from "./loading";
import CatalogoPage, { metadata } from "./page";

const { obtenerCatalogoPersonalMock, connectionMock } = vi.hoisted(() => ({
  obtenerCatalogoPersonalMock: vi.fn(),
  connectionMock: vi.fn(async () => undefined),
}));

vi.mock("next/server", () => ({
  connection: connectionMock,
}));

vi.mock("@/server/catalogo/obtenerCatalogoPersonal", () => ({
  obtenerCatalogoPersonal: obtenerCatalogoPersonalMock,
}));

describe("Ruta /catalogo (page, loading, error y ruta privada T-010)", () => {
  beforeEach(() => {
    obtenerCatalogoPersonalMock.mockReset();
    connectionMock.mockClear();
  });

  it("expone metadata y marca /catalogo como ruta privada", () => {
    expect(metadata).toEqual({ title: "Mi catálogo — Corte Limpio" });
    expect(esRutaPrivada("/catalogo")).toBe(true);
    expect(esRutaPrivada("/catalogo/sub")).toBe(true);
  });

  it("renderizaCatalogoPersonalDesdeElServidorConConnection", async () => {
    obtenerCatalogoPersonalMock.mockResolvedValue({
      disponible: true,
      catalogo: {
        materiales: [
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
        ],
        limites: { propios: 0, maximoPropios: 200 },
      },
    });

    const jsx = await CatalogoPage();
    render(jsx);

    expect(connectionMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Mi catálogo" })).toBeInTheDocument();
    expect(screen.getAllByText("Vidrio claro 6 mm").length).toBeGreaterThan(0);
  });

  it("CA_006_11_cuandoDisponibleEsFalseMuestraAvisoDisponiblePronto", async () => {
    obtenerCatalogoPersonalMock.mockResolvedValue({ disponible: false });
    const jsx = await CatalogoPage();
    render(jsx);

    expect(screen.getByText(/Esta función estará disponible pronto/i)).toBeInTheDocument();
  });

  it("renderizaEsqueletoYErrorConReintento", async () => {
    const user = userEvent.setup();
    const { container } = render(<CargandoCatalogo />);
    expect(screen.getByRole("status", { name: "Cargando catálogo" })).toBeInTheDocument();
    expect(container.innerHTML).toContain("motion-reduce:animate-none");

    const reset = vi.fn();
    render(<ErrorCatalogo error={new Error("fallo")} reset={reset} />);
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar tu catálogo");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
