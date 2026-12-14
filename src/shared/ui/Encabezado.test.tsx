import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Encabezado, EncabezadoApp } from "./Encabezado";

const { pathnameMock } = vi.hoisted(() => ({
  pathnameMock: vi.fn<() => string | null>(() => "/cotizaciones"),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock(),
}));

describe("shared/ui/Encabezado (EncabezadoApp)", () => {
  beforeEach(() => {
    pathnameMock.mockReturnValue("/cotizaciones");
  });

  it("CA_004_07_y_CA_004_18_RenderizaMarcaIsotipoNavegacionYAriaCurrentEnCotizaciones", () => {
    expect(EncabezadoApp).toBe(Encabezado);

    const { container } = render(<Encabezado />);

    const logo = container.querySelector("img");
    expect(logo).not.toBeNull();
    expect(logo).toHaveAttribute("alt", "");
    expect(logo?.getAttribute("src")).toContain("isotipo-corte-limpio.png");
    expect(logo).toHaveAttribute("width", "40");
    expect(logo).toHaveAttribute("height", "40");

    const tituloMarca = screen.getByText("Corte Limpio");
    expect(tituloMarca).toBeInTheDocument();
    expect(tituloMarca.className).toContain("text-marca-marino");
    expect(screen.getByText("Copiloto de vidriería y aluminio")).toBeInTheDocument();

    const enlaceLista = screen.getByRole("link", { name: "Mis cotizaciones" });
    const enlaceNueva = screen.getByRole("link", { name: "Nueva cotización" });
    const enlaceSalir = screen.getByRole("link", { name: "Cerrar sesión" });

    expect(enlaceLista).toHaveAttribute("href", "/cotizaciones");
    expect(enlaceLista).toHaveAttribute("aria-current", "page");
    expect(enlaceLista.className).toContain("bg-marca-azul-suave");
    expect(enlaceLista.className).toContain("text-marca-azul");
    expect(enlaceNueva).toHaveAttribute("href", "/cotizar");
    expect(enlaceNueva).not.toHaveAttribute("aria-current");
    expect(enlaceNueva.className).toContain("bg-fondo");

    // NFR-004-06 y CA-004-07: "Cerrar sesión" debe ser un <a> común hacia /api/auth/logout
    expect(enlaceSalir.tagName).toBe("A");
    expect(enlaceSalir).toHaveAttribute("href", "/api/auth/logout");
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
  });

  it("CA_004_07_MarcaAriaCurrentEnCotizarYDetalleDeCotizacion", () => {
    pathnameMock.mockReturnValue("/cotizar");
    const { rerender } = render(<Encabezado />);

    expect(screen.getByRole("link", { name: "Nueva cotización" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Mis cotizaciones" })).not.toHaveAttribute(
      "aria-current",
    );

    pathnameMock.mockReturnValue("/cotizar/borrador");
    rerender(<Encabezado />);

    expect(screen.getByRole("link", { name: "Nueva cotización" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Nueva cotización" }).className).toContain(
      "bg-marca-azul-suave",
    );

    pathnameMock.mockReturnValue("/cotizaciones/01JFA1234567890ABCDEFGHJKM");
    rerender(<Encabezado />);

    expect(screen.getByRole("link", { name: "Mis cotizaciones" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Nueva cotización" })).not.toHaveAttribute(
      "aria-current",
    );

    pathnameMock.mockReturnValue("/perfil");
    rerender(<Encabezado />);

    expect(screen.getByRole("link", { name: "Mi taller" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Mis cotizaciones" })).not.toHaveAttribute(
      "aria-current",
    );

    pathnameMock.mockReturnValue("/catalogo");
    rerender(<Encabezado />);
    const enlaceCatalogo = screen.getByRole("link", { name: "Mi catálogo" });
    expect(enlaceCatalogo).toHaveAttribute("href", "/catalogo");
    expect(enlaceCatalogo).toHaveAttribute("aria-current", "page");
    expect(enlaceCatalogo.className).toContain("bg-marca-azul-suave");
  });

  it("ocultaNavegacionPrivadaEnSesionCerrada", () => {
    pathnameMock.mockReturnValue("/sesion-cerrada");
    render(<Encabezado />);

    expect(screen.getByText("Corte Limpio")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Navegación principal" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Cerrar sesión" })).not.toBeInTheDocument();
  });

  it("sinPathnameNoMarcaAriaCurrentEnNingunaSeccion", () => {
    pathnameMock.mockReturnValue(null);
    render(<Encabezado />);

    expect(screen.getByRole("link", { name: "Mis cotizaciones" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Nueva cotización" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
