import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { ResultadoBusquedaCotizaciones, ResumenCotizacion } from "../domain/modelos";
import { BarraFiltros } from "./BarraFiltros";
import { ChipsFiltros } from "./ChipsFiltros";
import { EstadoSinResultados } from "./EstadoSinResultados";
import { useBusquedaCotizaciones } from "./useBusquedaCotizaciones";
import { useResumen } from "./useResumen";

function crearResumen(numero: number, cliente = `Cliente ${numero}`): ResumenCotizacion {
  return {
    id: `01JF${String(numero).padStart(22, "0")}`,
    cliente,
    descripcionCorta: `Ventana corrediza #${numero}`,
    estado: "borrador",
    archivada: false,
    numeroPartidas: 1,
    partidasPendientes: 0,
    total: 1000 + numero,
    moneda: "MXN",
    creadaEn: "2026-12-13T16:00:00Z",
    actualizadaEn: null,
  };
}

function crearCasosFalsos(overrides?: Partial<CasosUsoCotizaciones>): CasosUsoCotizaciones {
  return {
    generarBorrador: vi.fn(),
    obtenerCotizacion: vi.fn(),
    actualizarPartidas: vi.fn(),
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(async () => exito({ cotizaciones: [crearResumen(1)] })),
    cambiarArchivo: vi.fn(),
    buscarCotizaciones: vi.fn(async () =>
      exito({ cotizaciones: [crearResumen(2, "Martínez")], revisionCompleta: true }),
    ),
    obtenerResumen: vi.fn(),
    ...overrides,
  };
}

describe("BarraFiltros, ChipsFiltros, EstadoSinResultados y useBusquedaCotizaciones (T-007)", () => {
  it("CA_005_05_EstadoSinResultadosYChipsFiltrosPermitenQuitarYLimpiarTodo", async () => {
    const user = userEvent.setup();
    const onLimpiar = vi.fn();
    render(<EstadoSinResultados onLimpiarFiltros={onLimpiar} />);
    expect(screen.getByText("No encontramos cotizaciones con esos filtros")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(onLimpiar).toHaveBeenCalledTimes(1);

    const onQuitarQ = vi.fn();
    const onQuitarEstado = vi.fn();
    const onQuitarFechas = vi.fn();
    const onLimpiarTodo = vi.fn();

    render(
      <ChipsFiltros
        filtros={{ q: "martinez", estado: "por_completar", desde: "2026-12-01", hasta: "2026-12-13" }}
        onQuitarBusqueda={onQuitarQ}
        onQuitarEstado={onQuitarEstado}
        onQuitarFechas={onQuitarFechas}
        onLimpiarTodo={onLimpiarTodo}
      />,
    );

    expect(screen.getByText("Búsqueda: martinez")).toBeInTheDocument();
    expect(screen.getByText("Por completar")).toBeInTheDocument();
    expect(screen.getByText("Del 2026-12-01 al 2026-12-13")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Quitar búsqueda" }));
    await user.click(screen.getByRole("button", { name: "Quitar filtro de estado" }));
    await user.click(screen.getByRole("button", { name: "Quitar filtro de fechas" }));
    await user.click(screen.getByRole("button", { name: "Limpiar todo" }));

    expect(onQuitarQ).toHaveBeenCalledTimes(1);
    expect(onQuitarEstado).toHaveBeenCalledTimes(1);
    expect(onQuitarFechas).toHaveBeenCalledTimes(1);
    expect(onLimpiarTodo).toHaveBeenCalledTimes(1);
  });

  it("CA_005_09_BarraFiltrosValidaRangoFechasLocalSinLlamarBffYManejaPanelMovil", async () => {
    const user = userEvent.setup();
    const onCambiarFechas = vi.fn();
    const onCambiarEstado = vi.fn();
    const onCambiarTexto = vi.fn();
    const onEnviarTexto = vi.fn();

    render(
      <BarraFiltros
        textoBusqueda="martinez"
        estado="completas"
        desde="2026-12-01"
        hasta="2026-12-13"
        onCambiarTexto={onCambiarTexto}
        onEnviarTexto={onEnviarTexto}
        onCambiarEstado={onCambiarEstado}
        onCambiarFechas={onCambiarFechas}
      />,
    );

    // Panel móvil muestra el conteo de filtros activos ("Filtros (2)") y cambia aria-expanded
    const toggleMovil = screen.getByRole("button", { name: /Filtros \(2\)/i });
    expect(toggleMovil).toHaveAttribute("aria-expanded", "false");
    await user.click(toggleMovil);
    expect(toggleMovil).toHaveAttribute("aria-expanded", "true");

    // Estado usa aria-pressed
    expect(screen.getByRole("button", { name: "Completas" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Por completar" }));
    expect(onCambiarEstado).toHaveBeenCalledWith("por_completar");

    // Abrir "Rango…" y enviar desde > hasta muestra error junto al campo sin llamar onCambiarFechas
    await user.click(screen.getByRole("button", { name: "Rango…" }));
    const campoDesde = screen.getByLabelText("Desde");
    const campoHasta = screen.getByLabelText("Hasta");
    fireEvent.change(campoDesde, { target: { value: "2026-12-13" } });
    fireEvent.change(campoHasta, { target: { value: "2026-12-01" } });
    await user.click(screen.getByRole("button", { name: "Aplicar rango" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "La fecha inicial no puede ser posterior a la final.",
    );
    expect(onCambiarFechas).not.toHaveBeenCalled();

    // Limpiar búsqueda con botón accesible
    await user.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
    expect(onCambiarTexto).toHaveBeenCalledWith("");
  });

  it("CA_005_04_Debounce400msEnviaPostSinPonerTextoEnUrlYEnterEnviaDeInmediato", async () => {
    vi.useFakeTimers();
    try {
      const buscarCotizaciones = vi.fn(async () =>
        exito({ cotizaciones: [crearResumen(10, "Martínez")], revisionCompleta: true }),
      );
      const casos = crearCasosFalsos({ buscarCotizaciones });

      const { result } = renderHook(() =>
        useBusquedaCotizaciones(
          { cotizaciones: [crearResumen(1)] },
          { archivadas: false, estado: "todas" },
          casos,
        ),
      );

      act(() => {
        result.current.actualizarTextoBusqueda("martinez");
      });

      act(() => {
        vi.advanceTimersByTime(399);
      });
      expect(buscarCotizaciones).not.toHaveBeenCalled();

      await act(async () => {
        vi.advanceTimersByTime(1);
        await Promise.resolve();
      });

      expect(buscarCotizaciones).toHaveBeenCalledTimes(1);
      expect(buscarCotizaciones).toHaveBeenCalledWith(
        expect.objectContaining({ q: "martinez", archivadas: false }),
      );
      expect(window.location.href).not.toContain("martinez");
      expect(result.current.tarjetas).toHaveLength(1);
      expect(result.current.tarjetas[0]?.cliente).toBe("Martínez");

      // Enter envía inmediatamente sin esperar 400 ms
      await act(async () => {
        result.current.actualizarTextoBusqueda("lopez");
        result.current.enviarBusquedaInmediata("lopez");
        await Promise.resolve();
      });
      expect(buscarCotizaciones).toHaveBeenCalledTimes(2);
      expect(buscarCotizaciones).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: "lopez" }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("CA_005_06_SeguirBuscandoAgregaSinDuplicadosCuandoRevisionCompletaEsFalse", async () => {
    const r1 = crearResumen(1, "Martínez 1");
    const r2 = crearResumen(2, "Martínez 2");
    const buscarCotizaciones = vi
      .fn()
      .mockResolvedValueOnce(
        exito({ cotizaciones: [r1], siguienteCursor: "cur-1", revisionCompleta: false }),
      )
      .mockResolvedValueOnce(
        exito({ cotizaciones: [r1, r2], revisionCompleta: true }),
      );
    const casos = crearCasosFalsos({ buscarCotizaciones });

    const { result } = renderHook(() =>
      useBusquedaCotizaciones(
        { cotizaciones: [] },
        { archivadas: false, estado: "todas" },
        casos,
      ),
    );

    await act(async () => {
      await result.current.aplicarEstado("por_completar");
    });
    expect(result.current.tarjetas).toHaveLength(1);
    expect(result.current.revisionCompleta).toBe(false);
    expect(result.current.siguienteCursor).toBe("cur-1");

    await act(async () => {
      await result.current.seguirBuscando();
    });
    expect(result.current.tarjetas).toHaveLength(2);
    expect(result.current.revisionCompleta).toBe(true);
    expect(result.current.siguienteCursor).toBeUndefined();
  });

  it("CA_005_11_RespuestasDesordenadasDescartanLaBusquedaAnteriorYConservanLaUltima", async () => {
    let resolverPrimera!: (v: ReturnType<typeof exito<ResultadoBusquedaCotizaciones>>) => void;
    let resolverSegunda!: (v: ReturnType<typeof exito<ResultadoBusquedaCotizaciones>>) => void;

    const buscarCotizaciones = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<ReturnType<typeof exito<ResultadoBusquedaCotizaciones>>>((res) => {
            resolverPrimera = res;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<ReturnType<typeof exito<ResultadoBusquedaCotizaciones>>>((res) => {
            resolverSegunda = res;
          }),
      );
    const casos = crearCasosFalsos({ buscarCotizaciones });

    const { result } = renderHook(() =>
      useBusquedaCotizaciones(
        { cotizaciones: [] },
        { archivadas: false, estado: "todas" },
        casos,
      ),
    );

    let p1!: Promise<void>;
    let p2!: Promise<void>;
    act(() => {
      p1 = result.current.enviarBusquedaInmediata("primera");
      p2 = result.current.enviarBusquedaInmediata("segunda");
    });

    // La segunda llega primero
    await act(async () => {
      resolverSegunda(exito({ cotizaciones: [crearResumen(20, "Segunda")], revisionCompleta: true }));
      await p2;
    });
    expect(result.current.tarjetas[0]?.cliente).toBe("Segunda");

    // La primera llega tarde y debe descartarse
    await act(async () => {
      resolverPrimera(exito({ cotizaciones: [crearResumen(10, "Primera vieja")], revisionCompleta: true }));
      await p1;
    });

    await waitFor(() => {
      expect(result.current.tarjetas).toHaveLength(1);
      expect(result.current.tarjetas[0]?.cliente).toBe("Segunda");
    });

    // Error cancelado no pisa el estado con AvisoError
    const casosCancelado = crearCasosFalsos({
      buscarCotizaciones: vi.fn(async () =>
        fallo({ codigo: "SOLICITUD_CANCELADA", mensaje: "Solicitud cancelada." }),
      ),
    });
    const { result: resCancel } = renderHook(() =>
      useBusquedaCotizaciones(
        { cotizaciones: [crearResumen(1)] },
        { archivadas: false, estado: "todas" },
        casosCancelado,
      ),
    );
    await act(async () => {
      await resCancel.current.aplicarEstado("completas");
    });
    expect(resCancel.current.error).toBeNull();
  });

  it("BarraFiltros_AtajosDeFecha_EnterYRangoValido_YEtiquetaSinFiltros", async () => {
    const user = userEvent.setup();
    const onCambiarFechas = vi.fn();
    const onCambiarEstado = vi.fn();
    const onCambiarTexto = vi.fn();
    const onEnviarTexto = vi.fn();

    render(
      <BarraFiltros
        textoBusqueda="aluminio"
        estado="todas"
        onCambiarTexto={onCambiarTexto}
        onEnviarTexto={onEnviarTexto}
        onCambiarEstado={onCambiarEstado}
        onCambiarFechas={onCambiarFechas}
      />,
    );

    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();

    // Escribir y enviar con Enter
    const input = screen.getByRole("searchbox");
    await user.type(input, "x");
    expect(onCambiarTexto).toHaveBeenCalled();
    fireEvent.submit(input.closest("form")!);
    expect(onEnviarTexto).toHaveBeenCalledWith("aluminio");

    // Atajos de fecha
    await user.click(screen.getByRole("button", { name: "Este mes" }));
    await user.click(screen.getByRole("button", { name: "Mes pasado" }));
    await user.click(screen.getByRole("button", { name: "Últimos 90 días" }));
    expect(onCambiarFechas).toHaveBeenCalledTimes(3);

    // Rango válido aplica fechas y limpia errores previos
    await user.click(screen.getByRole("button", { name: "Rango…" }));
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("Hasta"), { target: { value: "2026-11-30" } });
    await user.click(screen.getByRole("button", { name: "Aplicar rango" }));

    expect(onCambiarFechas).toHaveBeenLastCalledWith({
      desde: "2026-11-01",
      hasta: "2026-11-30",
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ChipsFiltros_CubreEstadoCompletas_SoloDesde_SoloHastaYVacios", () => {
    const noop = vi.fn();
    const { container, rerender } = render(
      <ChipsFiltros
        filtros={{ estado: "todas" }}
        onQuitarBusqueda={noop}
        onQuitarEstado={noop}
        onQuitarFechas={noop}
        onLimpiarTodo={noop}
      />,
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <ChipsFiltros
        filtros={{ estado: "completas", desde: "2026-12-01" }}
        onQuitarBusqueda={noop}
        onQuitarEstado={noop}
        onQuitarFechas={noop}
        onLimpiarTodo={noop}
      />,
    );
    expect(screen.getByText("Completas")).toBeInTheDocument();
    expect(screen.getByText("Desde 2026-12-01")).toBeInTheDocument();

    rerender(
      <ChipsFiltros
        filtros={{ hasta: "2026-12-13" }}
        onQuitarBusqueda={noop}
        onQuitarEstado={noop}
        onQuitarFechas={noop}
        onLimpiarTodo={noop}
      />,
    );
    expect(screen.getByText("Hasta 2026-12-13")).toBeInTheDocument();
  });

  it("useBusquedaCotizaciones_CubreFechas_Limpiar_Reintentar_401_UnCaracter_QuitarRestaurarYRerender", async () => {
    const assignMock = vi.fn();
    const replaceStateSpy = vi.spyOn(window.history, "replaceState");
    Object.defineProperty(window, "location", {
      writable: true,
      value: {
        href: "http://localhost:3000/cotizaciones",
        origin: "http://localhost:3000",
        assign: assignMock,
      },
    });

    try {
      const r1 = crearResumen(1, "Cliente Uno");
      const r2 = crearResumen(2, "Cliente Dos");
      const buscarCotizaciones = vi
        .fn()
        .mockResolvedValueOnce(exito({ cotizaciones: [], revisionCompleta: true }))
        .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "Falla temporal" }))
        .mockResolvedValueOnce(exito({ cotizaciones: [r2], revisionCompleta: true }))
        .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "Expiró" }));
      const listarCotizaciones = vi.fn(async () => exito({ cotizaciones: [r1] }));
      const casos = crearCasosFalsos({ buscarCotizaciones, listarCotizaciones });

      const { result, rerender } = renderHook(
        ({
          pagina,
          archivadas,
        }: {
          pagina: { cotizaciones: ResumenCotizacion[]; siguienteCursor?: string };
          archivadas: boolean;
        }) => useBusquedaCotizaciones(pagina, { archivadas, estado: "todas" }, casos),
        {
          initialProps: {
            pagina: { cotizaciones: [r1], siguienteCursor: "c1" } as {
              cotizaciones: ResumenCotizacion[];
              siguienteCursor?: string;
            },
            archivadas: true,
          },
        },
      );

      // 1 carácter se ignora tanto en debounce como en envío inmediato
      act(() => {
        result.current.actualizarTextoBusqueda("a");
      });
      await act(async () => {
        await result.current.enviarBusquedaInmediata("a");
      });
      expect(buscarCotizaciones).not.toHaveBeenCalled();

      // aplicarFechas sincroniza URL con vista=archivadas, desde y hasta y anuncia 0 resultados
      await act(async () => {
        await result.current.aplicarFechas({ desde: "2026-12-01", hasta: "2026-12-13" });
      });
      expect(result.current.anuncio).toBe("No se encontraron cotizaciones.");
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        "",
        "/cotizaciones?vista=archivadas&desde=2026-12-01&hasta=2026-12-13",
      );

      // Error y reintentar con ultimaPeticionRef
      await act(async () => {
        await result.current.aplicarEstado("completas");
      });
      expect(result.current.error?.codigo).toBe("ERROR_INTERNO");

      await act(async () => {
        await result.current.reintentar();
      });
      expect(result.current.error).toBeNull();
      expect(result.current.tarjetas).toHaveLength(1);
      expect(result.current.anuncio).toBe("Se encontraron 1 cotizaciones.");

      // quitarTarjeta y restaurarTarjetaEnLista (normal y duplicado)
      act(() => {
        result.current.quitarTarjeta(r2.id);
      });
      expect(result.current.tarjetas).toHaveLength(0);
      act(() => {
        result.current.restaurarTarjetaEnLista(r2, 0);
        result.current.restaurarTarjetaEnLista(r2, 0);
      });
      expect(result.current.tarjetas).toHaveLength(1);

      // limpiarFiltros vuelve a listarCotizaciones
      await act(async () => {
        await result.current.limpiarFiltros();
      });
      expect(listarCotizaciones).toHaveBeenCalledWith({ archivadas: true, cursor: undefined });

      // 401 redirige a /sesion-cerrada
      await act(async () => {
        await result.current.aplicarEstado("por_completar");
      });
      expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/sesion-cerrada");

      // Sin cursor, cargarMas es no-op; al cambiar props se reinicia todo
      rerender({ pagina: { cotizaciones: [r2] }, archivadas: false });
      expect(result.current.tarjetas[0]?.id).toBe(r2.id);
      expect(result.current.anuncio).toBe("");
      const llamadasAntes = listarCotizaciones.mock.calls.length;
      await act(async () => {
        await result.current.cargarMas();
      });
      expect(listarCotizaciones).toHaveBeenCalledTimes(llamadasAntes);
    } finally {
      replaceStateSpy.mockRestore();
    }
  });

  it("useResumen_SincronizaInicial_RefrescaEnExitoYNoPisaEnError", async () => {
    const inicial = {
      activas: 5,
      porCompletar: 2,
      archivadas: 1,
      mes: { periodo: "2026-12", totalCotizado: 10000, cotizaciones: 4, moneda: "MXN" as const },
      completo: true,
    };
    const actualizado = { ...inicial, activas: 4 };
    const otroInicial = { ...inicial, activas: 9 };

    const obtenerResumen = vi
      .fn()
      .mockResolvedValueOnce(exito(actualizado))
      .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "Falla" }));
    const casos = crearCasosFalsos({ obtenerResumen });

    const { result, rerender } = renderHook(
      ({ res }: { res?: typeof inicial }) => useResumen(casos, res),
      { initialProps: { res: undefined as typeof inicial | undefined } },
    );

    // Sin resumen inicial, refrescarResumen no llama al caso de uso
    await act(async () => {
      await result.current.refrescarResumen();
    });
    expect(obtenerResumen).not.toHaveBeenCalled();

    // Al recibir resumen inicial por props se sincroniza
    rerender({ res: inicial });
    expect(result.current.resumen?.activas).toBe(5);

    // Éxito actualiza el resumen
    await act(async () => {
      await result.current.refrescarResumen();
    });
    expect(result.current.resumen?.activas).toBe(4);

    // Error conserva el resumen actual
    await act(async () => {
      await result.current.refrescarResumen();
    });
    expect(result.current.resumen?.activas).toBe(4);

    // Rerender con nuevo resumenInicial actualiza estado
    rerender({ res: otroInicial });
    expect(result.current.resumen?.activas).toBe(9);
  });
});
