import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ErrorCotizaciones from "./error";
import CargandoCotizaciones from "./loading";
import CotizacionesPage, { metadata } from "./page";

const { obtenerListaInicialMock, obtenerResumenMock } = vi.hoisted(() => ({
  obtenerListaInicialMock: vi.fn(),
  obtenerResumenMock: vi.fn(),
}));

vi.mock("@/server/cotizaciones/obtenerListaInicial", () => ({
  obtenerListaInicial: obtenerListaInicialMock,
}));

vi.mock("@/server/cotizaciones/obtenerResumen", () => ({
  obtenerResumen: obtenerResumenMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const RESUMEN_BASE = {
  activas: 12,
  archivadas: 1,
  porCompletar: 3,
  completo: true,
  mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" as const },
};

describe("Ruta /cotizaciones (page, loading y error)", () => {
  beforeEach(() => {
    obtenerListaInicialMock.mockReset();
    obtenerResumenMock.mockReset();
    obtenerResumenMock.mockResolvedValue(RESUMEN_BASE);
  });

  it("expone metadata con el titulo de Mis cotizaciones", () => {
    expect(metadata).toEqual({
      title: "Mis cotizaciones — Corte Limpio",
    });
  });

  it("pide resumen y activas en paralelo por defecto y renderiza tarjetas desde el servidor", async () => {
    obtenerListaInicialMock.mockResolvedValue({
      cotizaciones: [
        {
          id: "01JFA1234567890ABCDEFGHJKM",
          cliente: "Obra Norte",
          descripcionCorta: "Dos ventanas corredizas",
          estado: "borrador",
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

    expect(obtenerResumenMock).toHaveBeenCalledTimes(1);
    expect(obtenerListaInicialMock).toHaveBeenCalledWith({ archivadas: false, estado: "todas" });
    expect(screen.getByRole("heading", { name: "Mis cotizaciones" })).toBeInTheDocument();
    expect(screen.getByText("12 activas")).toBeInTheDocument();
    expect(screen.getByText("Obra Norte")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cargar más" })).toBeInTheDocument();
  });

  it("CA_005_08_AplicaFiltrosValidosDesdeUrlEnRenderDelServidorEIgnoraInvalidos", async () => {
    obtenerListaInicialMock.mockResolvedValue({
      cotizaciones: [
        {
          id: "01JFA1234567890ABCDEFGHJKN",
          cliente: "Obra Sur",
          descripcionCorta: "Puerta abatible",
          estado: "borrador",
          archivada: false,
          numeroPartidas: 1,
          partidasPendientes: 0,
          total: 3200,
          moneda: "MXN",
          creadaEn: "2026-12-10T10:00:00Z",
          actualizadaEn: null,
        },
      ],
      siguienteCursor: "cur-ssr",
      revisionCompleta: false,
    });

    const jsx = await CotizacionesPage({
      searchParams: Promise.resolve({
        estado: "completas",
        desde: "2026-12-01",
        hasta: "2026-12-13",
      }),
    });
    render(jsx);

    expect(obtenerListaInicialMock).toHaveBeenCalledWith({
      archivadas: false,
      estado: "completas",
      desde: "2026-12-01",
      hasta: "2026-12-13",
    });
    expect(screen.getByText("Del 2026-12-01 al 2026-12-13")).toBeInTheDocument();
    expect(screen.getByText("Obra Sur")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seguir buscando" })).toBeInTheDocument();

    // Filtros inválidos en URL se ignoran
    obtenerListaInicialMock.mockResolvedValue({ cotizaciones: [] });
    await CotizacionesPage({
      searchParams: Promise.resolve({
        vista: "archivadas",
        estado: "invalido",
        desde: "2026-12-13",
        hasta: "2026-12-01",
      }),
    });
    expect(obtenerListaInicialMock).toHaveBeenLastCalledWith({
      archivadas: true,
      estado: "todas",
    });
  });

  it("renderiza el esqueleto de carga reservando alto de resumen y tarjetas sin animacion si reduce movimiento", () => {
    const { container } = render(<CargandoCotizaciones />);
    expect(screen.getByRole("status", { name: "Cargando cotizaciones" })).toBeInTheDocument();
    expect(container.innerHTML).toContain("min-h-[104px]");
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
