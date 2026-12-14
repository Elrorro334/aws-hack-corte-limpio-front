import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { PaginaCotizaciones, ResumenCotizacion } from "../domain/modelos";
import { ListaCotizaciones } from "./ListaCotizaciones";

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

  it("integraResumen_BarraFiltros_Chips_EstadoSinResultadosYSeguirBuscando", async () => {
    const user = userEvent.setup();
    const r1 = crearResumen(1, { cliente: "Martínez" });
    const r2 = crearResumen(2, { cliente: "López" });

    const buscarCotizaciones = vi
      .fn()
      .mockResolvedValueOnce(exito({ cotizaciones: [r1], siguienteCursor: "c-busq", revisionCompleta: false }))
      .mockResolvedValueOnce(exito({ cotizaciones: [r2], revisionCompleta: true }))
      .mockResolvedValueOnce(exito({ cotizaciones: [], revisionCompleta: true }))
      .mockResolvedValue(exito({ cotizaciones: [r1], revisionCompleta: true }));

    const listarCotizaciones = vi.fn(async () => exito({ cotizaciones: [r1, r2] }));
    const casos = crearCasosFalsos({ buscarCotizaciones, listarCotizaciones });

    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [r1] }}
        archivadas={false}
        casosUso={casos}
        resumenInicial={{
          activas: 5,
          porCompletar: 2,
          archivadas: 0,
          mes: { periodo: "2026-12", totalCotizado: 15000, cotizaciones: 4, moneda: "MXN" },
          completo: true,
        }}
      />,
    );

    // Clic en tarjeta "Por completar" dispara búsqueda con revisionCompleta=false -> aparece "Seguir buscando"
    await user.click(screen.getByRole("button", { name: /cotizaciones por completar/i }));
    const botonSeguir = await screen.findByRole("button", { name: "Seguir buscando" });
    await user.click(botonSeguir);
    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /Ventana corrediza/ })).toHaveLength(2);
    });

    // Clic en tarjeta "Mes en curso" devuelve vacío -> muestra EstadoSinResultados y "Limpiar filtros"
    await user.click(screen.getByRole("button", { name: /cotizado en diciembre/i }));
    expect(buscarCotizaciones).toHaveBeenLastCalledWith(
      expect.objectContaining({
        desde: expect.stringMatching(/^\d{4}-\d{2}-01$/),
        hasta: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      }),
    );
    const limpiarSinResultados = await screen.findByRole("button", { name: "Limpiar filtros" });
    await user.click(limpiarSinResultados);
    await waitFor(() => {
      expect(listarCotizaciones).toHaveBeenCalledTimes(1);
    });

    // Enviar búsqueda por Enter + filtro estado + quitar chips individuales y "Limpiar todo"
    const input = screen.getByRole("searchbox");
    await user.type(input, "martinez{enter}");
    await user.click(screen.getByRole("button", { name: "Completas" }));
    await user.click(screen.getByRole("button", { name: "Este mes" }));

    await user.click(await screen.findByRole("button", { name: "Quitar búsqueda" }));
    expect(input).toHaveValue("");
    expect(buscarCotizaciones).toHaveBeenLastCalledWith(
      expect.objectContaining({ estado: "completas", q: undefined }),
    );

    await user.click(await screen.findByRole("button", { name: "Quitar filtro de estado" }));
    expect(buscarCotizaciones).toHaveBeenLastCalledWith(
      expect.objectContaining({ estado: "todas" }),
    );

    const llamadasListarAntesFechas = listarCotizaciones.mock.calls.length;
    await user.click(await screen.findByRole("button", { name: "Quitar filtro de fechas" }));
    await waitFor(() => {
      expect(listarCotizaciones.mock.calls.length).toBeGreaterThan(llamadasListarAntesFechas);
    });

    // Re-aplicar estado y pulsar "Limpiar todo" en ChipsFiltros
    await user.click(screen.getByRole("button", { name: "Completas" }));
    const llamadasListarAntesLimpiarTodo = listarCotizaciones.mock.calls.length;
    await user.click(await screen.findByRole("button", { name: "Limpiar todo" }));
    await waitFor(() => {
      expect(listarCotizaciones.mock.calls.length).toBeGreaterThan(llamadasListarAntesLimpiarTodo);
    });

    // Clic en tarjeta "Activas" limpia filtros
    const llamadasListarAntesActivas = listarCotizaciones.mock.calls.length;
    await user.click(screen.getByRole("button", { name: /cotizaciones activas/i }));
    await waitFor(() => {
      expect(listarCotizaciones.mock.calls.length).toBeGreaterThan(llamadasListarAntesActivas);
    });
  });

  it("noMuestraSeguirBuscandoSiNoHayCursorAunqueRevisionCompletaSeaFalse", () => {
    const casos = crearCasosFalsos();
    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [crearResumen(1)], revisionCompleta: false }}
        archivadas={false}
        casosUso={casos}
      />,
    );
    expect(screen.queryByRole("button", { name: "Seguir buscando" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cargar más" })).not.toBeInTheDocument();
  });
});
