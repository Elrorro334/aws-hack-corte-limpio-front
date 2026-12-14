import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ErrorCotizaciones from "./error";
import CargandoCotizaciones from "./loading";
import CotizacionesPage, { metadata } from "./page";

const { obtenerListaInicialMock } = vi.hoisted(() => ({
  obtenerListaInicialMock: vi.fn(),
}));

vi.mock("@/server/cotizaciones/obtenerListaInicial", () => ({
  obtenerListaInicial: obtenerListaInicialMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("Ruta /cotizaciones (page, loading y error)", () => {
  beforeEach(() => {
    obtenerListaInicialMock.mockReset();
  });

  it("expone metadata con el titulo de Mis cotizaciones", () => {
    expect(metadata).toEqual({
      title: "Mis cotizaciones — Corte Limpio",
    });
  });

  it("pide activas por defecto y renderiza tarjetas desde el servidor", async () => {
    obtenerListaInicialMock.mockResolvedValue({
      cotizaciones: [
        {
          id: "01JFA1234567890ABCDEFGHJKM",
          cliente: "Obra Norte",
          descripcionCorta: "Dos ventanas corredizas",
          estado: "completa",
          archivada: false,
          numeroPartidas: 2,
          partidasPendientes: 0,
          total: 5200,
          moneda: "MXN",
          creadaEn: "2026-04-12T10:00:00Z",
          actualizadaEn: "2026-04-12T10:30:00Z",
        },
      ],
      siguienteCursor: "cursor-2",
    });

    const jsx = await CotizacionesPage({ searchParams: Promise.resolve({}) });
    render(jsx);

    expect(obtenerListaInicialMock).toHaveBeenCalledWith({ archivadas: false });
    expect(screen.getByRole("heading", { name: "Mis cotizaciones" })).toBeInTheDocument();
    expect(screen.getByText("Obra Norte")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cargar más" })).toBeInTheDocument();
  });

  it("pide archivadas cuando vista=archivadas y normaliza cliente y fecha nulos", async () => {
    obtenerListaInicialMock.mockResolvedValue({
      cotizaciones: [
        {
          id: "01JFA1234567890ABCDEFGHJKN",
          cliente: null,
          descripcionCorta: "Puerta abatible",
          estado: "incompleta",
          archivada: true,
          numeroPartidas: 1,
          partidasPendientes: 1,
          total: 0,
          moneda: "MXN",
          creadaEn: "2026-04-12T10:00:00Z",
          actualizadaEn: null,
        },
      ],
    });

    const jsx = await CotizacionesPage({
      searchParams: Promise.resolve({ vista: "archivadas" }),
    });
    render(jsx);

    expect(obtenerListaInicialMock).toHaveBeenCalledWith({ archivadas: true });
    expect(screen.getByText("Sin cliente")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cargar más" })).not.toBeInTheDocument();
  });

  it("renderiza el esqueleto de carga con role status y sin animacion si reduce movimiento", () => {
    const { container } = render(<CargandoCotizaciones />);
    expect(screen.getByRole("status", { name: "Cargando cotizaciones" })).toBeInTheDocument();
    expect(container.innerHTML).toContain("min-h-[132px]");
    expect(container.innerHTML).toContain("motion-reduce:animate-none");
  });

  it("renderiza estado de error generico y permite reintentar llamando a reset", async () => {
    const usuario = userEvent.setup();
    const reset = vi.fn();

    render(<ErrorCotizaciones error={new Error("fallo temporal")} reset={reset} />);

    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar tus cotizaciones");
    await usuario.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
