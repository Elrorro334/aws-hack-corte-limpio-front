import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CotizarPage from "./cotizar/page";
import CotizacionNotFoundPage from "./cotizaciones/[id]/not-found";
import CotizacionDetallePage from "./cotizaciones/[id]/page";
import RootLayout, { metadata, viewport } from "./layout";
import HomePage from "./page";

const { redirectMock, interMock, connectionMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(),
  interMock: vi.fn(() => ({ variable: "--font-inter" })),
  connectionMock: vi.fn(() => Promise.resolve()),
}));

vi.mock("next/server", () => ({
  connection: connectionMock,
}));

vi.mock("next/navigation", () => ({
  redirect: (destino: string) => redirectMock(destino),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/cotizaciones",
}));

vi.mock("next/font/google", () => ({
  Inter: interMock,
}));

describe("Rutas de App Router", () => {
  it("HomePage_RedirigeACotizaciones", () => {
    HomePage();
    expect(redirectMock).toHaveBeenCalledWith("/cotizaciones");
  });

  it("CotizarPage_RenderizaFormulario", () => {
    render(<CotizarPage />);
    expect(screen.getByRole("heading", { name: "Generar cotización asistida" })).toBeInTheDocument();
  });

  it("CotizacionDetallePage_y_NotFoundPage_Renderizan", async () => {
    const jsx = await CotizacionDetallePage({
      params: Promise.resolve({ id: "01JFA1234567890ABCDEFGHJKM" }),
    });
    render(jsx);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando cotización");

    render(<CotizacionNotFoundPage />);
    expect(screen.getByRole("heading", { name: "Cotización no encontrada" })).toBeInTheDocument();
  });

  it("RootLayout_RenderizaContenidoConEncabezado", async () => {
    expect(interMock).toHaveBeenCalledWith({
      subsets: ["latin"],
      display: "swap",
      variable: "--font-inter",
    });
    expect(metadata).toEqual({
      title: "Corte Limpio — Copiloto de cotización",
      description:
        "Convierte descripciones de vidriería y cancelería en cotizaciones estructuradas, trazables y editables.",
    });
    expect(viewport).toEqual({ width: "device-width", initialScale: 1 });

    const layoutTree = await RootLayout({ children: <p>Contenido principal</p> });
    expect(connectionMock).toHaveBeenCalledTimes(1);
    expect(layoutTree.props.lang).toBe("es");
    expect(layoutTree.props.children.props.className).toContain("overflow-x-hidden");

    const { container } = render(layoutTree);
    expect(container).toHaveTextContent("Corte Limpio");
    expect(container).toHaveTextContent("Contenido principal");
    expect(container.innerHTML).toContain("max-w-5xl");
  });
});
