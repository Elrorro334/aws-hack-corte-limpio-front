import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import AppLayout from "./(app)/layout";
import CotizarPage from "./(app)/cotizar/page";
import CotizacionNotFoundPage from "./(app)/cotizaciones/[id]/not-found";
import CotizacionDetallePage from "./(app)/cotizaciones/[id]/page";
import PublicoLayout from "./(publico)/layout";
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

vi.mock("next/link", () => ({
  default: ({ prefetch, ...props }: ComponentProps<"a"> & { prefetch?: boolean }) => (
    <a {...props} data-prefetch={prefetch} />
  ),
}));

describe("Rutas de App Router (grupos app y publico)", () => {
  it("presenta el cotizador al taller sin redirigir al visitante", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Cotiza tus trabajos de aluminio");
    const empezar = screen.getAllByRole("link", { name: "Empezar a cotizar" });
    expect(empezar).toHaveLength(2);
    for (const enlace of empezar) expect(enlace).toHaveAttribute("href", "/cotizar");
    const misCotizaciones = screen.getByRole("link", { name: "Mis cotizaciones" });
    expect(misCotizaciones).toHaveAttribute("href", "/cotizaciones");
    for (const enlace of [...empezar, misCotizaciones]) {
      expect(enlace).toHaveAttribute("data-prefetch", "false");
    }
    expect(screen.getByText(/por WhatsApp/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tu taller, tus precios" })).toBeVisible();
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("conserva focos visibles, objetivos táctiles y contenedores adaptables en la portada", () => {
    render(<HomePage />);
    for (const enlace of screen.getAllByRole("link")) {
      expect(enlace).toHaveClass("focus-visible:outline-2");
      expect(enlace.className).toMatch(/\bmin-h-(11|12)\b/);
    }
    expect(screen.getByRole("banner").firstElementChild).toHaveClass("max-w-7xl", "flex-wrap");
    expect(screen.getByRole("heading", { level: 1 }).parentElement?.parentElement).toHaveClass("max-w-7xl", "lg:grid-cols-2");
    expect(screen.getByRole("region", { name: "Así se usa en el taller" })).toHaveClass("max-w-7xl");
    expect(screen.getByRole("heading", { name: "Tu taller, tus precios" }).parentElement?.parentElement).toHaveClass("max-w-7xl", "lg:grid-cols-2");
    expect(screen.getByRole("contentinfo").firstElementChild).toHaveClass("max-w-7xl", "flex-wrap");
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
