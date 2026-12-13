import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CotizarPage from "./cotizar/page";
import CotizacionNotFoundPage from "./cotizaciones/[id]/not-found";
import CotizacionDetallePage from "./cotizaciones/[id]/page";
import RootLayout from "./layout";
import HomePage from "./page";

const redirectMock = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (destino: string) => redirectMock(destino),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "--font-inter" }),
}));

describe("Rutas de App Router", () => {
  it("HomePage_RedirigeACotizar", () => {
    HomePage();
    expect(redirectMock).toHaveBeenCalledWith("/cotizar");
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

  it("RootLayout_RenderizaContenidoConEncabezado", () => {
    const { container } = render(
      <RootLayout>
        <p>Contenido principal</p>
      </RootLayout>,
    );
    expect(container).toHaveTextContent("Corte Limpio");
    expect(container).toHaveTextContent("Contenido principal");
  });
});
