import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AppLayout from "./(app)/layout";
import CotizarPage from "./(app)/cotizar/page";
import CotizacionNotFoundPage from "./(app)/cotizaciones/[id]/not-found";
import CotizacionDetallePage from "./(app)/cotizaciones/[id]/page";
import HomePage from "./(app)/page";
import PublicoLayout from "./(publico)/layout";
import RootLayout, { metadata, viewport } from "./layout";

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

describe("Rutas de App Router (grupos app y publico)", () => {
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

  it("RootLayout_AppLayout_y_PublicoLayout_RenderizanCorrectamente", async () => {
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

    const layoutTree = await RootLayout({ children: <p>Raíz</p> });
    expect(connectionMock).toHaveBeenCalledTimes(1);
    expect(layoutTree.props.lang).toBe("es");
    expect(layoutTree.props.children.props.className).toContain("overflow-x-hidden");

    const { container: appContainer } = render(
      <AppLayout>
        <p>Contenido app</p>
      </AppLayout>,
    );
    expect(appContainer).toHaveTextContent("Corte Limpio");
    expect(appContainer).toHaveTextContent("Contenido app");
    expect(appContainer.innerHTML).toContain("max-w-5xl");

    const { container: pubContainer } = render(
      <PublicoLayout>
        <p>Contenido público</p>
      </PublicoLayout>,
    );
    expect(pubContainer).toHaveTextContent("Corte Limpio");
    expect(pubContainer).toHaveTextContent("Contenido público");
    expect(pubContainer).not.toHaveTextContent("Cerrar sesión");
  });
});
