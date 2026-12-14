import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { PaginaCotizaciones, ResumenCotizacion } from "../domain/modelos";
import { ListaCotizaciones } from "./ListaCotizaciones";
import { useListaCotizaciones } from "./useListaCotizaciones";

function crearResumen(numero: number, overrides?: Partial<ResumenCotizacion>): ResumenCotizacion {
  return {
    id: `01JF${String(numero).padStart(22, "0")}`,
    cliente: `Cliente ${numero}`,
    descripcionCorta: `Ventana corrediza #${numero}`,
    estado: "borrador",
    archivada: false,
    numeroPartidas: 2,
    partidasPendientes: numero === 2 ? 1 : 0,
    total: 1000 + numero,
    moneda: "MXN",
    creadaEn: "2026-12-13T16:00:00Z",
    actualizadaEn: null,
    ...overrides,
  };
}

function crearCasosFalsos(overrides?: Partial<CasosUsoCotizaciones>): CasosUsoCotizaciones {
  return {
    generarBorrador: vi.fn(),
    obtenerCotizacion: vi.fn(),
    actualizarPartidas: vi.fn(),
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(async () => exito({ cotizaciones: [] })),
    cambiarArchivo: vi.fn(),
    buscarCotizaciones: vi.fn(async () => exito({ cotizaciones: [], revisionCompleta: true })),
    obtenerResumen: vi.fn(),
    ...overrides,
  };
}

describe("ListaCotizaciones (/cotizaciones)", () => {
  it("CA_004_01_y_CA_004_16_RenderizaTarjetasInicialesSinPedirDatosAlMontar", () => {
    const casos = crearCasosFalsos();
    const inicial: PaginaCotizaciones = {
      cotizaciones: [
        crearResumen(3, { cliente: null }),
        crearResumen(2, { partidasPendientes: 1, total: 3656.32 }),
        crearResumen(1, { numeroPartidas: 1 }),
      ],
    };

    render(<ListaCotizaciones paginaInicial={inicial} archivadas={false} casosUso={casos} />);

    expect(casos.listarCotizaciones).not.toHaveBeenCalled();
    const enlaces = screen.getAllByRole("link", { name: /Ventana corrediza/ });
    expect(enlaces).toHaveLength(3);
    expect(enlaces[0]).toHaveAttribute("href", `/cotizaciones/${inicial.cotizaciones[0]?.id}`);
    expect(screen.getByText("Sin cliente")).toBeInTheDocument();
    expect(screen.getByText("$3,656.32")).toBeInTheDocument();
    expect(screen.getByText("1 por completar")).toBeInTheDocument();
    expect(screen.getByText("1 partida")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cargar más" })).not.toBeInTheDocument();
  });

  it("CA_004_02_CargarMasPagina45TarjetasDeduplicaYDesapareceAlFinal", async () => {
    const user = userEvent.setup();
    const p1 = Array.from({ length: 20 }, (_, i) => crearResumen(45 - i));
    const p2 = [
      crearResumen(26), // duplicada adrede para verificar deduplicación
      ...Array.from({ length: 20 }, (_, i) => crearResumen(25 - i)),
    ];
    const p3 = Array.from({ length: 5 }, (_, i) => crearResumen(5 - i));

    const listarCotizaciones = vi
      .fn()
      .mockResolvedValueOnce(exito({ cotizaciones: p2, siguienteCursor: "cur-2" }))
      .mockResolvedValueOnce(exito({ cotizaciones: p3 }));

    const casos = crearCasosFalsos({ listarCotizaciones });
    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: p1, siguienteCursor: "cur-1" }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /Ventana corrediza/ })).toHaveLength(40);
    });
    expect(listarCotizaciones).toHaveBeenNthCalledWith(1, { archivadas: false, cursor: "cur-1" });

    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /Ventana corrediza/ })).toHaveLength(45);
    });
    expect(listarCotizaciones).toHaveBeenNthCalledWith(2, { archivadas: false, cursor: "cur-2" });
    expect(screen.queryByRole("button", { name: "Cargar más" })).not.toBeInTheDocument();
  });

  it("CA_004_03_VistasMuestranEnlacesYMarcaAriaCurrent", () => {
    const casos = crearCasosFalsos();
    const { rerender } = render(
      <ListaCotizaciones paginaInicial={{ cotizaciones: [] }} archivadas={false} casosUso={casos} />,
    );

    const tabActivas = screen.getByRole("link", { name: "Activas" });
    const tabArchivadas = screen.getByRole("link", { name: "Archivadas" });
    expect(tabActivas).toHaveAttribute("href", "/cotizaciones");
    expect(tabActivas).toHaveAttribute("aria-current", "page");
    expect(tabActivas.className).toContain("bg-marca-azul text-superficie");
    expect(tabActivas.className).toContain("min-h-[44px]");
    expect(tabArchivadas).toHaveAttribute("href", "/cotizaciones?vista=archivadas");
    expect(tabArchivadas).not.toHaveAttribute("aria-current");
    expect(tabArchivadas.className).toContain("bg-superficie text-texto");

    rerender(
      <ListaCotizaciones paginaInicial={{ cotizaciones: [] }} archivadas={true} casosUso={casos} />,
    );
    const tabArchivadasActiva = screen.getByRole("link", { name: "Archivadas" });
    expect(tabArchivadasActiva).toHaveAttribute("aria-current", "page");
    expect(tabArchivadasActiva.className).toContain("bg-marca-azul text-superficie");
    expect(screen.getByRole("link", { name: "Activas" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Activas" }).className).toContain(
      "bg-superficie text-texto",
    );
  });

  it("CA_004_04_EstadoVacioEnActivasYArchivadas", () => {
    const casos = crearCasosFalsos();
    const { rerender } = render(
      <ListaCotizaciones paginaInicial={{ cotizaciones: [] }} archivadas={false} casosUso={casos} />,
    );

    const cta = screen.getByRole("link", { name: /Crear mi primera cotización/i });
    expect(cta).toHaveAttribute("href", "/cotizar");

    rerender(
      <ListaCotizaciones paginaInicial={{ cotizaciones: [] }} archivadas={true} casosUso={casos} />,
    );
    expect(screen.getByText(/No tienes cotizaciones archivadas/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Crear mi primera cotización/i })).not.toBeInTheDocument();
  });

  it("CA_004_09_Error500AlCargarMasConservaTarjetasYPermiteReintentar", async () => {
    const user = userEvent.setup();
    const p1 = Array.from({ length: 20 }, (_, i) => crearResumen(25 - i));
    const p2 = Array.from({ length: 5 }, (_, i) => crearResumen(5 - i));

    const listarCotizaciones = vi
      .fn()
      .mockResolvedValueOnce(
        fallo({
          codigo: "ERROR_INTERNO",
          mensaje: "Ocurrió un error al cargar las cotizaciones.",
          solicitudId: "req-lista-500",
        }),
      )
      .mockResolvedValueOnce(exito({ cotizaciones: p2 }));

    const casos = crearCasosFalsos({ listarCotizaciones });
    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: p1, siguienteCursor: "cur-1" }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Referencia: req-lista-500");
    expect(screen.getAllByRole("link", { name: /Ventana corrediza/ })).toHaveLength(20);

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /Ventana corrediza/ })).toHaveLength(25);
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("CA_004_15_RenderizaClienteYDescripcionComoTextoLiteralSinHtml", () => {
    const casos = crearCasosFalsos();
    const xssCliente = "<img src=x onerror=alert(1)>";
    const xssDesc = "<script>alert('xss')</script>";

    const { container } = render(
      <ListaCotizaciones
        paginaInicial={{
          cotizaciones: [crearResumen(1, { cliente: xssCliente, descripcionCorta: xssDesc })],
        }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    expect(screen.getByText(xssCliente)).toBeInTheDocument();
    expect(screen.getByText(xssDesc)).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
  });

  it("cargarMas_Ante401RedirigeASesionCerrada", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: {
        href: "http://localhost:3000/cotizaciones",
        origin: "http://localhost:3000",
        assign: assignMock,
      },
    });

    const listarCotizaciones = vi.fn(async () =>
      fallo({ codigo: "NO_AUTENTICADO", mensaje: "Sesión expirada." }),
    );
    const casos = crearCasosFalsos({ listarCotizaciones });
    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [crearResumen(1)], siguienteCursor: "cur-1" }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/sesion-cerrada");
    });
  });

  it("useListaCotizaciones_AnunciaNuevas_IgnoraSinCursorODuplicadas_YReiniciaAlCambiarProps", async () => {
    const r1 = crearResumen(1);
    const r2 = crearResumen(2);
    let resolver!: (val: ReturnType<typeof exito<PaginaCotizaciones>>) => void;
    const listarCotizaciones = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<ReturnType<typeof exito<PaginaCotizaciones>>>((res) => {
            resolver = res;
          }),
      )
      .mockResolvedValueOnce(exito({ cotizaciones: [r2] }));
    const casos = crearCasosFalsos({ listarCotizaciones });

    const { result, rerender } = renderHook(
      ({ pagina, archivadas }: { pagina: PaginaCotizaciones; archivadas: boolean }) =>
        useListaCotizaciones(pagina, archivadas, casos),
      { initialProps: { pagina: { cotizaciones: [r1], siguienteCursor: "c1" } as PaginaCotizaciones, archivadas: false } },
    );

    expect(result.current.anuncio).toBe("");

    // Mientras carga, segunda llamada se ignora y cargandoMas es true
    let promesa!: Promise<void>;
    act(() => {
      promesa = result.current.cargarMas();
    });
    expect(result.current.cargandoMas).toBe(true);
    await act(async () => {
      await result.current.cargarMas();
    });
    expect(listarCotizaciones).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolver(exito({ cotizaciones: [r1, r2], siguienteCursor: "c2" }));
      await promesa;
    });
    expect(result.current.tarjetas).toHaveLength(2);
    expect(result.current.anuncio).toBe("Se cargaron 1 cotizaciones más.");

    // restaurarTarjetaEnLista ignora si el id ya existe
    act(() => {
      result.current.restaurarTarjetaEnLista(r1, 0);
    });
    expect(result.current.tarjetas).toHaveLength(2);

    // Página con solo duplicados no cambia anuncio a 0
    await act(async () => {
      await result.current.cargarMas();
    });
    expect(result.current.siguienteCursor).toBeUndefined();

    // Sin cursor, cargarMas no llama al caso de uso
    const llamadasAntes = listarCotizaciones.mock.calls.length;
    await act(async () => {
      await result.current.cargarMas();
    });
    expect(listarCotizaciones).toHaveBeenCalledTimes(llamadasAntes);

    // Al cambiar paginaInicial se reinician tarjetas y anuncio
    const nuevaPagina: PaginaCotizaciones = { cotizaciones: [crearResumen(9)] };
    rerender({ pagina: nuevaPagina, archivadas: false });
    expect(result.current.tarjetas).toHaveLength(1);
    expect(result.current.tarjetas[0]?.id).toBe(crearResumen(9).id);
    expect(result.current.anuncio).toBe("");

    // Al cambiar solo archivadas también reinicia
    rerender({ pagina: nuevaPagina, archivadas: true });
    expect(result.current.anuncio).toBe("");
  });
});
