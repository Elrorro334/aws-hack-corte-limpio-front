import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion, ResumenCotizacion } from "../domain/modelos";
import { AvisoDeshacer } from "./AvisoDeshacer";
import { ListaCotizaciones } from "./ListaCotizaciones";

function crearResumen(numero: number, overrides?: Partial<ResumenCotizacion>): ResumenCotizacion {
  return {
    id: `01JF${String(numero).padStart(22, "0")}`,
    cliente: `Cliente ${numero}`,
    descripcionCorta: `Ventana corrediza #${numero}`,
    estado: "borrador",
    archivada: false,
    numeroPartidas: 2,
    partidasPendientes: 0,
    total: 1000 + numero,
    moneda: "MXN",
    creadaEn: "2026-12-13T16:00:00Z",
    actualizadaEn: null,
    ...overrides,
  };
}

function crearCotizacionResultado(id: string, archivada: boolean): Cotizacion {
  return {
    id,
    estado: "borrador",
    cliente: "Cliente 1",
    descripcion: "Ventana corrediza",
    partidas: [],
    totales: { subtotal: 1000, ivaTasa: 0.16, iva: 160, total: 1160, moneda: "MXN" },
    creadaEn: "2026-12-13T16:00:00Z",
    actualizadaEn: "2026-12-13T16:05:00Z",
    archivada,
    archivadaEn: archivada ? "2026-12-13T16:05:00Z" : null,
  };
}

function crearCasosFalsos(overrides?: Partial<CasosUsoCotizaciones>): CasosUsoCotizaciones {
  return {
    generarBorrador: vi.fn(),
    obtenerCotizacion: vi.fn(),
    actualizarPartidas: vi.fn(),
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(async () => exito({ cotizaciones: [] })),
    cambiarArchivo: vi.fn(async (id, archivada) => exito(crearCotizacionResultado(id, archivada))),
    buscarCotizaciones: vi.fn(async () => exito({ cotizaciones: [], revisionCompleta: true })),
    obtenerResumen: vi.fn(),
    ...overrides,
  };
}

describe("Archivar y restaurar en ListaCotizaciones (T-007)", () => {
  it("CA_004_05_ArchivarSinDialogoMueveFocoAnunciaYDeshacerRestauraEnSuLugar", async () => {
    const user = userEvent.setup();
    const r1 = crearResumen(1);
    const r2 = crearResumen(2);
    const r3 = crearResumen(3);
    const cambiarArchivo = vi.fn(async (id: string, archivada: boolean) =>
      exito(crearCotizacionResultado(id, archivada)),
    );
    const casos = crearCasosFalsos({ cambiarArchivo });

    const { container } = render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [r1, r2, r3] }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    expect(screen.getByRole("heading", { name: "Mis cotizaciones" })).toHaveAttribute("tabIndex", "-1");
    const regionLive = container.querySelector('[aria-live="polite"].sr-only');
    expect(regionLive).toHaveTextContent("");

    const botonArchivar1 = screen.getByRole("button", { name: "Archivar cotización de Cliente 1" });
    await user.click(botonArchivar1);

    // No debe abrir ningún diálogo de confirmación
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cambiarArchivo).toHaveBeenNthCalledWith(1, r1.id, true);

    await waitFor(() => {
      expect(screen.queryByText("Cliente 1")).not.toBeInTheDocument();
    });
    expect(regionLive).toHaveTextContent("");

    // El foco pasa al enlace de la siguiente tarjeta (Cliente 2)
    const enlaceCliente2 = screen.getByRole("link", { name: /Cliente 2/ });
    expect(document.activeElement).toBe(enlaceCliente2);

    // El aviso anuncia "Cotización archivada" con aria-live="polite" y clase motion-reduce
    const aviso = screen.getByRole("status");
    expect(aviso).toHaveAttribute("aria-live", "polite");
    expect(aviso).toHaveTextContent("Cotización archivada");
    expect(aviso.className).toContain("motion-reduce:transition-none");

    // Deshacer la regresa a su lugar original (índice 0) y anuncia "Cotización restaurada."
    await user.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(cambiarArchivo).toHaveBeenNthCalledWith(2, r1.id, false);

    await waitFor(() => {
      const enlaces = screen.getAllByRole("link", { name: /Ventana corrediza/ });
      expect(enlaces).toHaveLength(3);
      expect(enlaces[0]).toHaveAttribute("href", `/cotizaciones/${r1.id}`);
    });
    expect(regionLive).toHaveTextContent("Cotización restaurada.");
  });

  it("AvisoDeshacer_DesapareceExactamenteALos8SegundosConTemporizadorFalso", () => {
    vi.useFakeTimers();
    try {
      const onCerrar = vi.fn();
      const onDeshacer = vi.fn();

      const { container } = render(
        <AvisoDeshacer
          mensaje="Cotización archivada"
          procesando={false}
          onDeshacer={onDeshacer}
          onCerrar={onCerrar}
        />,
      );

      expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
      expect(container.innerHTML).toContain("motion-reduce:transition-none");

      act(() => {
        vi.advanceTimersByTime(7999);
      });
      expect(onCerrar).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onCerrar).toHaveBeenCalledTimes(1);

      // Desmontar antes de los 8 s cancela el temporizador
      const onCerrarDesmontado = vi.fn();
      const { unmount } = render(
        <AvisoDeshacer
          mensaje="Cotización archivada"
          procesando={false}
          onDeshacer={onDeshacer}
          onCerrar={onCerrarDesmontado}
        />,
      );
      unmount();
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(onCerrarDesmontado).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("Archivar_DeshabilitaYMarcaAriaBusyMientrasCarga", async () => {
    let resolver!: (valor: ReturnType<typeof exito<Cotizacion>>) => void;
    const cambiarArchivo = vi.fn(
      () =>
        new Promise<ReturnType<typeof exito<Cotizacion>>>((res) => {
          resolver = res;
        }),
    );
    const r1 = crearResumen(1);
    const r2 = crearResumen(2);
    const casos = crearCasosFalsos({ cambiarArchivo });

    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [r1, r2] }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    const boton = screen.getByRole("button", { name: "Archivar cotización de Cliente 1" });
    const boton2 = screen.getByRole("button", { name: "Archivar cotización de Cliente 2" });
    fireEvent.click(boton);

    expect(boton).toBeDisabled();
    expect(boton).toHaveAttribute("aria-busy", "true");
    expect(boton2).toBeDisabled();

    await act(async () => {
      resolver(exito(crearCotizacionResultado(r1.id, true)));
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(screen.queryByText("Cliente 1")).not.toBeInTheDocument();
    });
  });

  it("Archivar_ErrorMuestraAvisoErrorYConservaLaTarjetaConReintento", async () => {
    const user = userEvent.setup();
    const r1 = crearResumen(1);
    const cambiarArchivo = vi
      .fn()
      .mockResolvedValueOnce(
        fallo({
          codigo: "ERROR_INTERNO",
          mensaje: "No se pudo archivar.",
          solicitudId: "req-arch-500",
        }),
      )
      .mockResolvedValueOnce(exito(crearCotizacionResultado(r1.id, true)));
    const casos = crearCasosFalsos({ cambiarArchivo });

    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [r1] }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Archivar cotización de Cliente 1" }));

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Referencia: req-arch-500");
    expect(screen.getByText("Cliente 1")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(screen.queryByText("Cliente 1")).not.toBeInTheDocument();
    });
  });

  it("RestaurarEnArchivadas_QuitaTarjetaYAnunciaRestaurada", async () => {
    const user = userEvent.setup();
    const r1 = crearResumen(1, { archivada: true });
    const r2 = crearResumen(2, { archivada: true });
    const cambiarArchivo = vi.fn(async (id: string, archivada: boolean) =>
      exito(crearCotizacionResultado(id, archivada)),
    );
    const casos = crearCasosFalsos({ cambiarArchivo });

    const { container } = render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [r1, r2] }}
        archivadas={true}
        casosUso={casos}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Restaurar cotización de Cliente 2" }));
    expect(cambiarArchivo).toHaveBeenCalledWith(r2.id, false);

    await waitFor(() => {
      expect(screen.queryByText("Cliente 2")).not.toBeInTheDocument();
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(container.querySelector('[aria-live="polite"].sr-only')).toHaveTextContent(
      "Cotización restaurada.",
    );
    // Si era la última tarjeta, el foco pasa a la anterior (Cliente 1)
    expect(document.activeElement).toBe(screen.getByRole("link", { name: /Cliente 1/ }));
  });

  it("Archivar_UltimaTarjetaEnfocaEncabezado_Y401RedirigeASesionCerrada", async () => {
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

    const r1 = crearResumen(1, { cliente: null });
    const cambiarArchivo = vi
      .fn()
      .mockResolvedValueOnce(exito(crearCotizacionResultado(r1.id, true)))
      .mockResolvedValueOnce(
        fallo({ codigo: "ERROR_INTERNO", mensaje: "Error al deshacer.", solicitudId: "req-undo" }),
      )
      .mockResolvedValueOnce(exito(crearCotizacionResultado(r1.id, false)))
      .mockResolvedValueOnce(
        fallo({ codigo: "NO_AUTENTICADO", mensaje: "Sesión expirada." }),
      );
    const casos = crearCasosFalsos({ cambiarArchivo });

    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [r1] }}
        archivadas={false}
        casosUso={casos}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Archivar cotización de Sin cliente" }));
    await waitFor(() => {
      expect(screen.getByText(/Crear mi primera cotización/i)).toBeInTheDocument();
    });
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Mis cotizaciones" }));

    // Fallo en Deshacer muestra AvisoError y permite reintentar
    await user.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Referencia: req-undo");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(screen.getByText("Sin cliente")).toBeInTheDocument();
    });

    // 401 al archivar redirige a /sesion-cerrada
    await user.click(screen.getByRole("button", { name: "Archivar cotización de Sin cliente" }));
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/sesion-cerrada");
    });
  });

  it("AvisoDeshacer_SeOcultaALos8sEnListaYAlCambiarDeVistaLimpiaAvisoYError", async () => {
    vi.useFakeTimers();
    try {
      const r1 = crearResumen(1);
      const r2 = crearResumen(2);
      const casos = crearCasosFalsos();

      const { rerender, container } = render(
        <ListaCotizaciones
          paginaInicial={{ cotizaciones: [r1, r2] }}
          archivadas={false}
          casosUso={casos}
        />,
      );

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Archivar cotización de Cliente 1" }));
        await Promise.resolve();
      });
      expect(screen.getByRole("status")).toHaveTextContent("Cotización archivada");

      act(() => {
        vi.advanceTimersByTime(8000);
      });
      expect(screen.queryByRole("status")).not.toBeInTheDocument();

      // Archiva la segunda y cambia de pestaña: limpia AvisoDeshacer y anuncio
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Archivar cotización de Cliente 2" }));
        await Promise.resolve();
      });
      expect(screen.getByRole("status")).toBeInTheDocument();

      rerender(
        <ListaCotizaciones
          paginaInicial={{ cotizaciones: [] }}
          archivadas={true}
          casosUso={casos}
        />,
      );
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(container.querySelector('[aria-live="polite"].sr-only')).toHaveTextContent("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("CA_005_07_ArchivarRefrescaElResumenYActualizaElContador", async () => {
    const user = userEvent.setup();
    const r1 = crearResumen(1);
    const obtenerResumen = vi.fn(async () =>
      exito({
        activas: 11,
        archivadas: 2,
        porCompletar: 2,
        completo: true,
        mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" as const },
      }),
    );
    const casos = crearCasosFalsos({ obtenerResumen });

    render(
      <ListaCotizaciones
        paginaInicial={{ cotizaciones: [r1] }}
        archivadas={false}
        casosUso={casos}
        resumenInicial={{
          activas: 12,
          archivadas: 1,
          porCompletar: 3,
          completo: true,
          mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" },
        }}
      />,
    );

    expect(screen.getByText("3 por completar")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Archivar cotización de Cliente 1" }));

    await waitFor(() => {
      expect(obtenerResumen).toHaveBeenCalledTimes(1);
      expect(screen.getByText("2 por completar")).toBeInTheDocument();
    });
  });
});
