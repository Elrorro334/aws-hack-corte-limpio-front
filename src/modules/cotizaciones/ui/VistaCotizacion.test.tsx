import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";
import { PreguntasAclaratorias } from "./PreguntasAclaratorias";
import { TablaPartidas } from "./TablaPartidas";
import { useActualizarPartidas } from "./useActualizarPartidas";
import { useCotizacion } from "./useCotizacion";
import { VistaCotizacion } from "./VistaCotizacion";

function crearCotizacionCompleta(): Cotizacion {
  return {
    id: "01JFA1234567890ABCDEFGHJKM",
    estado: "borrador",
    cliente: "Sra. López",
    descripcion: "2 ventanas corredizas 1.50 x 1.20",
    partidas: [
      {
        id: "p1",
        tipoPieza: "ventana_corrediza",
        anchoMm: 1500,
        altoMm: 1200,
        cantidad: 2,
        lineaAluminio: "linea_2",
        acabado: "natural",
        vidrio: "claro_6mm",
        notas: "Entrega urgente",
        estado: "completa",
        preguntas: [],
        materialesFaltantes: [],
        areaVidrioM2: 3.6,
        metrosLinealesPerfil: 10.8,
        importe: 1000,
      },
      {
        id: "p2",
        tipoPieza: "ventana_fija",
        anchoMm: 1000,
        altoMm: 1000,
        cantidad: 1,
        lineaAluminio: "linea_2",
        acabado: "natural",
        vidrio: "claro_6mm",
        notas: null,
        estado: "completa",
        preguntas: [],
        materialesFaltantes: [],
        areaVidrioM2: 1,
        metrosLinealesPerfil: 4,
        importe: 500,
      },
    ],
    totales: { subtotal: 1500, ivaTasa: 0.16, iva: 240, total: 1740, moneda: "MXN" },
    creadaEn: "2026-12-12T10:00:00Z",
    actualizadaEn: null,
  };
}

function crearCasos(overrides?: Partial<CasosUsoCotizaciones>): CasosUsoCotizaciones {
  const base = crearCotizacionCompleta();
  return {
    generarBorrador: vi.fn(async () => exito(base)),
    obtenerCotizacion: vi.fn(async () => exito(base)),
    actualizarPartidas: vi.fn(async () => exito(base)),
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(async () => exito({ cotizaciones: [] })),
    cambiarArchivo: vi.fn(async () => exito(base)),
    buscarCotizaciones: vi.fn(async () => exito({ cotizaciones: [], revisionCompleta: true })),
    obtenerResumen: vi.fn(),
    ...overrides,
  };
}

describe("VistaCotizacion (/cotizaciones/[id])", () => {
  it("CA_001_02_MuestraPartidasCompletasYTotalesDelApiSinRecalcular", async () => {
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("sin portapapeles"));
    const casos = crearCasos();

    const { container } = render(<VistaCotizacion id="01JFA1234567890ABCDEFGHJKM" casosUso={casos} />);

    expect(await screen.findByText("Cotización en borrador")).toBeInTheDocument();
    expect(screen.getByText("Solicitud original:")).toBeInTheDocument();
    expect(screen.getAllByText("Completa")).toHaveLength(2);
    expect(screen.getByText("Ventana corrediza")).toBeInTheDocument();
    expect(screen.getByText("Ventana fija")).toBeInTheDocument();
    expect(screen.getByText("1.50 m × 1.20 m")).toBeInTheDocument();
    const primeraTarjeta = container.querySelector("li[data-estado='completa']")!;
    expect(primeraTarjeta.textContent).toContain("Cantidad: 2");
    expect(primeraTarjeta.textContent).toContain("Medidas: 1.50 m × 1.20 m");
    expect(screen.getByText("3.60 m²")).toBeInTheDocument();
    expect(screen.getByText("10.80 ml")).toBeInTheDocument();
    expect(screen.getByText("IVA (16%)")).toBeInTheDocument();
    expect(screen.getByText(/1,740\.00/)).toBeInTheDocument();
    expect(screen.getByText("Notas: Entrega urgente")).toBeInTheDocument();
    expect(container.querySelector("li[data-estado='completa']")?.className).toContain("border-borde");

    await user.click(screen.getByRole("button", { name: "Copiar enlace" }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: "Enlace copiado" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Enlace copiado" }));
    expect(screen.getByRole("button", { name: "Copiar enlace" })).toBeInTheDocument();
  });

  it("copiarEnlace_ReiniciaEtiquetaALosDosSegundos", async () => {
    vi.useFakeTimers();
    try {
      const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
      const casos = crearCasos();
      render(<VistaCotizacion id="01JFA1234567890ABCDEFGHJKM" casosUso={casos} />);

      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.getByText("Cotización en borrador")).toBeInTheDocument();

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copiar enlace" }));
        await Promise.resolve();
      });
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("button", { name: "Enlace copiado" })).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1999);
      });
      expect(screen.getByRole("button", { name: "Enlace copiado" })).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole("button", { name: "Copiar enlace" })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("CA_001_05_Ante404MuestraNoEncontradaConEnlaceACotizar", async () => {
    const casos = crearCasos({
      obtenerCotizacion: vi.fn(async () =>
        fallo({ codigo: "COTIZACION_NO_ENCONTRADA", mensaje: "No existe." }),
      ),
    });

    render(<VistaCotizacion id="inexistente" casosUso={casos} />);

    expect(await screen.findByRole("heading", { name: "Cotización no encontrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a cotizar" })).toHaveAttribute("href", "/cotizar");
  });

  it("CA_001_03_y_CA_001_04_ResaltaIncompletaYSinPrecioYRecalculaAlGuardar", async () => {
    const user = userEvent.setup();
    const inicial: Cotizacion = {
      id: "01JFA1234567890ABCDEFGHJKM",
      estado: "borrador",
      cliente: null,
      descripcion: "Cancel de baño y ventana templada",
      partidas: [
        {
          id: "p-inc",
          tipoPieza: "cancel_bano",
          anchoMm: 1200,
          altoMm: null,
          cantidad: 1,
          lineaAluminio: "linea_2",
          acabado: "negro",
          vidrio: "claro_6mm",
          notas: null,
          estado: "incompleta",
          preguntas: ["¿Cuál es el alto del cancel de baño?"],
          materialesFaltantes: [],
          areaVidrioM2: null,
          metrosLinealesPerfil: null,
          importe: null,
        },
        {
          id: "p-sin",
          tipoPieza: "vitrina",
          anchoMm: 1000,
          altoMm: 1000,
          cantidad: 1,
          lineaAluminio: null,
          acabado: null,
          vidrio: null,
          notas: null,
          estado: "sin_precio",
          preguntas: [],
          materialesFaltantes: ["vidrio:templado_10mm"],
          areaVidrioM2: null,
          metrosLinealesPerfil: null,
          importe: null,
        },
      ],
      totales: { subtotal: 0, ivaTasa: 0.16, iva: 0, total: 0, moneda: "MXN" },
      creadaEn: "2026-12-12T10:00:00Z",
      actualizadaEn: null,
    };

    const recalculada: Cotizacion = {
      ...inicial,
      partidas: [
        {
          ...inicial.partidas[0],
          altoMm: 1900,
          estado: "completa",
          preguntas: [],
          areaVidrioM2: 2.28,
          metrosLinealesPerfil: 6.2,
          importe: 2500,
        },
        inicial.partidas[1],
      ],
      totales: { subtotal: 2500, ivaTasa: 0.16, iva: 400, total: 2900, moneda: "MXN" },
    };

    const actualizarPartidas = vi.fn(async () => exito(recalculada));
    const casos = crearCasos({
      obtenerCotizacion: vi.fn(async () => exito(inicial)),
      actualizarPartidas,
    });

    const { container } = render(<VistaCotizacion id={inicial.id} casosUso={casos} />);

    expect(await screen.findByText("¿Cuál es el alto del cancel de baño?")).toBeInTheDocument();
    expect(screen.getByText("Incompleta")).toBeInTheDocument();
    expect(screen.getByText("Sin precio")).toBeInTheDocument();
    expect(screen.getByText("vidrio:templado_10mm")).toBeInTheDocument();
    expect(screen.getAllByText("Sin definir").length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText("Por definir").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector("li[data-estado='incompleta']")?.className).toContain("border-alerta/50");
    expect(container.querySelector("li[data-estado='sin_precio']")?.className).toContain("border-peligro/40");

    await user.click(screen.getByRole("button", { name: "Completar" }));
    expect(screen.getByLabelText("Línea de aluminio")).toHaveValue("linea_2");
    expect(screen.getByLabelText("Acabado")).toHaveValue("negro");
    expect(screen.getByLabelText("Vidrio")).toHaveValue("claro_6mm");
    expect(screen.getByLabelText("Notas")).toHaveValue("");
    await user.selectOptions(screen.getByLabelText("Tipo de pieza"), "puerta_abatible");
    fireEvent.change(screen.getByLabelText("Ancho (m)"), { target: { value: "1.20" } });
    fireEvent.change(screen.getByLabelText("Alto (m)"), { target: { value: "1.90" } });
    fireEvent.change(screen.getByLabelText("Línea de aluminio"), { target: { value: "linea_2" } });
    fireEvent.change(screen.getByLabelText("Acabado"), { target: { value: "negro" } });
    fireEvent.change(screen.getByLabelText("Vidrio"), { target: { value: "claro_6mm" } });
    fireEvent.change(screen.getByLabelText("Notas"), { target: { value: "Con chapa" } });
    await user.click(screen.getByRole("button", { name: "Guardar y recalcular" }));

    await waitFor(() => {
      expect(actualizarPartidas).toHaveBeenCalledWith(inicial.id, [
        {
          id: "p-inc",
          tipoPieza: "puerta_abatible",
          anchoMm: 1200,
          altoMm: 1900,
          cantidad: 1,
          lineaAluminio: "linea_2",
          acabado: "negro",
          vidrio: "claro_6mm",
          notas: "Con chapa",
        },
        {
          id: "p-sin",
          tipoPieza: "vitrina",
          anchoMm: 1000,
          altoMm: 1000,
          cantidad: 1,
          lineaAluminio: null,
          acabado: null,
          vidrio: null,
          notas: null,
        },
      ]);
    });

    expect(await screen.findByText(/2,900\.00/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar y recalcular" })).not.toBeInTheDocument();
  });

  it("TablaPartidasYPartidaEditable_EditanTodosLosCamposYNormalizanVacios", async () => {
    const user = userEvent.setup();
    const onActualizarPartidas = vi.fn(async () => true);
    render(
      <TablaPartidas
        partidas={[crearCotizacionCompleta().partidas[0]]}
        guardando={false}
        onActualizarPartidas={onActualizarPartidas}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.getByLabelText("Ancho (m)")).toHaveValue(1.5);
    expect((screen.getByLabelText("Ancho (m)") as HTMLInputElement).value).toBe("1.50");
    expect(screen.getByLabelText("Alto (m)")).toHaveValue(1.2);
    expect((screen.getByLabelText("Alto (m)") as HTMLInputElement).value).toBe("1.20");
    expect(screen.getByLabelText("Línea de aluminio")).toHaveValue("linea_2");
    expect(screen.getByLabelText("Acabado")).toHaveValue("natural");
    expect(screen.getByLabelText("Vidrio")).toHaveValue("claro_6mm");
    expect(screen.getByLabelText("Notas")).toHaveValue("Entrega urgente");

    const guardarBtn = screen.getByRole("button", { name: "Guardar y recalcular" });
    expect(guardarBtn).not.toBeDisabled();

    fireEvent.change(screen.getByLabelText("Ancho (m)"), { target: { value: "2.10" } });
    fireEvent.change(screen.getByLabelText("Línea de aluminio"), { target: { value: "linea_3" } });
    fireEvent.change(screen.getByLabelText("Acabado"), { target: { value: "blanco" } });
    fireEvent.change(screen.getByLabelText("Vidrio"), { target: { value: "templado_10mm" } });
    fireEvent.change(screen.getByLabelText("Notas"), { target: { value: "   " } });
    await user.click(guardarBtn);

    expect(onActualizarPartidas).toHaveBeenCalledWith([
      {
        id: "p1",
        tipoPieza: "ventana_corrediza",
        anchoMm: 2100,
        altoMm: 1200,
        cantidad: 2,
        lineaAluminio: "linea_3",
        acabado: "blanco",
        vidrio: "templado_10mm",
        notas: null,
      },
    ]);
  });

  it("manejaErrorDeCargaYErrorAlGuardar429", async () => {
    const user = userEvent.setup();
    const inicial = crearCotizacionCompleta();

    const obtenerCotizacion = vi
      .fn()
      .mockResolvedValueOnce(
        fallo({ codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Servicio no disponible" }),
      )
      .mockResolvedValueOnce(exito(inicial));

    const actualizarPartidas = vi.fn(async () =>
      fallo({
        codigo: "LIMITE_EXCEDIDO",
        mensaje: "Demasiadas solicitudes.",
        reintentarEnSegundos: 8,
      }),
    );

    const casos = crearCasos({ obtenerCotizacion, actualizarPartidas });
    render(<VistaCotizacion id={inicial.id} casosUso={casos} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Servicio no disponible");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Cotización en borrador")).toBeInTheDocument();

    const botonesEditar = screen.getAllByRole("button", { name: "Editar" });
    await user.click(botonesEditar[0]);

    const cantInput = screen.getByLabelText("Cantidad");
    await user.clear(cantInput);
    await user.type(cantInput, "0");
    await user.click(screen.getByRole("button", { name: "Guardar y recalcular" }));
    expect(screen.getByText("La cantidad debe ser al menos 1.")).toBeInTheDocument();

    await user.clear(cantInput);
    await user.type(cantInput, "3");
    await user.click(screen.getByRole("button", { name: "Guardar y recalcular" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("8 segundos");
    expect(screen.getByRole("button", { name: "Guardar y recalcular" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("button", { name: "Guardar y recalcular" })).not.toBeInTheDocument();
  });

  it("PreguntasAclaratorias_NoRenderizaCuandoCompletaOSinMensajes", () => {
    const { container, rerender } = render(
      <PreguntasAclaratorias estado="completa" preguntas={["algo"]} materialesFaltantes={["m1"]} />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<PreguntasAclaratorias estado="incompleta" preguntas={[]} materialesFaltantes={[]} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<PreguntasAclaratorias estado="incompleta" preguntas={["¿Medida?"]} materialesFaltantes={[]} />);
    expect(screen.getByText("¿Medida?")).toBeInTheDocument();
    expect(screen.queryByText(/catálogo vigente/)).not.toBeInTheDocument();

    rerender(<PreguntasAclaratorias estado="sin_precio" preguntas={[]} materialesFaltantes={["vidrio:x"]} />);
    expect(screen.getByText("vidrio:x")).toBeInTheDocument();
    expect(screen.queryByText(/Datos por aclarar/)).not.toBeInTheDocument();
  });

  it("useCotizacion_y_useActualizarPartidas_Manejan401_Temporizador429_y_LimpiarError", async () => {
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { origin: "http://localhost:3000", assign: assignMock },
    });

    const casos401 = crearCasos({
      obtenerCotizacion: vi.fn(async () =>
        fallo({ codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión." }),
      ),
      actualizarPartidas: vi.fn(async () =>
        fallo({ codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión." }),
      ),
    });

    const { unmount } = renderHook(() => useCotizacion(casos401, "01XYZ"));
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith(
        "http://localhost:3000/api/auth/login?returnTo=%2Fcotizaciones%2F01XYZ",
      );
    });
    unmount();

    // Verifica recarga, cambio de id y cancelación en desmontaje de useCotizacion
    let resolverPendiente!: (val: ReturnType<typeof exito<Cotizacion>>) => void;
    const obtenerMock = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<ReturnType<typeof exito<Cotizacion>>>((res) => {
            resolverPendiente = res;
          }),
      )
      .mockResolvedValueOnce(exito(crearCotizacionCompleta()))
      .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "Reauth" }));
    const casosCot = crearCasos({ obtenerCotizacion: obtenerMock });
    const {
      result: resDesmontado,
      unmount: unmountPendiente,
    } = renderHook(({ idCot }) => useCotizacion(casosCot, idCot), {
      initialProps: { idCot: "id-pendiente" },
    });
    expect(resDesmontado.current.cargando).toBe(true);
    unmountPendiente();
    await act(async () => {
      resolverPendiente(exito(crearCotizacionCompleta()));
      await Promise.resolve();
    });

    const {
      result: resCot,
      rerender: rerenderCot,
      unmount: unmountCot,
    } = renderHook(({ idCot }) => useCotizacion(casosCot, idCot), {
      initialProps: { idCot: "id-uno" },
    });
    await waitFor(() => expect(resCot.current.cargando).toBe(false));
    expect(resCot.current.cotizacion?.id).toBe("01JFA1234567890ABCDEFGHJKM");

    assignMock.mockClear();
    rerenderCot({ idCot: "id-dos" });
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith(
        "http://localhost:3000/api/auth/login?returnTo=%2Fcotizaciones%2Fid-dos",
      );
    });
    unmountCot();

    vi.useFakeTimers();
    try {
      let resolverGuardar!: (val: ReturnType<typeof exito<Cotizacion>>) => void;
      const casosHook = crearCasos({
        actualizarPartidas: vi
          .fn()
          .mockResolvedValueOnce(fallo({ codigo: "LIMITE_EXCEDIDO", mensaje: "Cuota." }))
          .mockResolvedValueOnce(fallo({ codigo: "COTIZACION_NO_EDITABLE", mensaje: "No editable." }))
          .mockImplementationOnce(
            () =>
              new Promise((res) => {
                resolverGuardar = res;
              }),
          )
          .mockResolvedValueOnce(fallo({ codigo: "LIMITE_EXCEDIDO", mensaje: "Cuota 2." }))
          .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "Expirado." })),
      });
      const { result, unmount: unmountAct } = renderHook(() => useActualizarPartidas(casosHook));
      expect(vi.getTimerCount()).toBe(0);

      await act(async () => {
        const res = await result.current.guardar("01XYZ", []);
        expect(res).toBeNull();
      });

      expect(result.current.esperaSegundos).toBe(5);
      expect(result.current.error?.mensaje).toBe("Cuota.");
      expect(vi.getTimerCount()).toBeGreaterThan(0);

      act(() => {
        vi.advanceTimersByTime(4000);
      });
      expect(result.current.esperaSegundos).toBe(1);

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(result.current.esperaSegundos).toBe(0);
      expect(vi.getTimerCount()).toBe(0);

      // Error distinto de LIMITE_EXCEDIDO no inicia temporizador
      await act(async () => {
        await result.current.guardar("01XYZ", []);
      });
      expect(result.current.error?.mensaje).toBe("No editable.");
      expect(result.current.esperaSegundos).toBe(0);
      expect(vi.getTimerCount()).toBe(0);

      // Verifica guardando=true durante la llamada pendiente
      let promesaPendiente!: Promise<Cotizacion | null>;
      act(() => {
        promesaPendiente = result.current.guardar("01XYZ", []);
      });
      expect(result.current.guardando).toBe(true);
      await act(async () => {
        resolverGuardar(exito(crearCotizacionCompleta()));
        await promesaPendiente;
      });
      expect(result.current.guardando).toBe(false);

      act(() => {
        result.current.limpiarError();
      });
      expect(result.current.error).toBeNull();

      // Verifica que unmount limpie el intervalo activo
      await act(async () => {
        await result.current.guardar("01XYZ", []);
      });
      expect(vi.getTimerCount()).toBeGreaterThan(0);
      unmountAct();
      expect(vi.getTimerCount()).toBe(0);

      assignMock.mockClear();
      const { result: result401, unmount: unmount401 } = renderHook(() => useActualizarPartidas(casosHook));
      await act(async () => {
        await result401.current.guardar("01XYZ", []);
      });
      expect(assignMock).toHaveBeenCalledTimes(1);
      expect(assignMock).toHaveBeenLastCalledWith(
        "http://localhost:3000/api/auth/login?returnTo=%2Fcotizaciones%2F01XYZ",
      );
      unmount401();
    } finally {
      vi.useRealTimers();
    }
  });

  it("CA_004_06_CotizacionArchivadaMuestraAvisoBloqueaEdicionYRestaurarLaVuelveEditable", async () => {
    const user = userEvent.setup();
    const archivada: Cotizacion = {
      ...crearCotizacionCompleta(),
      archivada: true,
      archivadaEn: "2026-12-13T18:00:00Z",
    };
    const restaurada: Cotizacion = {
      ...crearCotizacionCompleta(),
      archivada: false,
      archivadaEn: null,
    };
    const cambiarArchivo = vi
      .fn()
      .mockResolvedValueOnce(
        fallo({ codigo: "ERROR_INTERNO", mensaje: "Error al restaurar.", solicitudId: "req-rest-1" }),
      )
      .mockResolvedValueOnce(exito(restaurada));

    const casos = crearCasos({
      obtenerCotizacion: vi.fn(async () => exito(archivada)),
      cambiarArchivo,
    });

    render(<VistaCotizacion id={archivada.id} casosUso={casos} />);

    expect(await screen.findByText("Cotización archivada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();

    // Si falla restaurar, muestra AvisoError y mantiene modo solo lectura
    await user.click(screen.getByRole("button", { name: "Restaurar" }));
    expect(cambiarArchivo).toHaveBeenNthCalledWith(1, archivada.id, false);
    expect(await screen.findByRole("alert")).toHaveTextContent("Referencia: req-rest-1");
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();

    // Al reintentar y recibir éxito, desaparece el aviso y se habilita la edición
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(cambiarArchivo).toHaveBeenNthCalledWith(2, archivada.id, false);
    await waitFor(() => {
      expect(screen.queryByText("Cotización archivada")).not.toBeInTheDocument();
    });
    expect(screen.getAllByRole("button", { name: "Editar" })).toHaveLength(2);
  });

  it("CA_004_06_CotizacionSinCampoArchivadaSigueEditable", async () => {
    const sinCampo = crearCotizacionCompleta();
    delete sinCampo.archivada;
    const casos = crearCasos({
      obtenerCotizacion: vi.fn(async () => exito(sinCampo)),
    });

    render(<VistaCotizacion id={sinCampo.id} casosUso={casos} />);

    expect(await screen.findByText("Cotización en borrador")).toBeInTheDocument();
    expect(screen.queryByText("Cotización archivada")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Editar" })).toHaveLength(2);
  });

  it("CA_006_06_ActualizarPreciosReenviaPartidasActualesYSeOcultaEnArchivadas", async () => {
    const user = userEvent.setup();
    const inicial = crearCotizacionCompleta();
    const recalculada = {
      ...inicial,
      totales: { subtotal: 5000, ivaTasa: 0.16, iva: 800, total: 5800, moneda: "MXN" as const },
    };
    const actualizarPartidas = vi.fn(async () => exito(recalculada));
    const casos = crearCasos({
      obtenerCotizacion: vi.fn(async () => exito(inicial)),
      actualizarPartidas,
    });

    const { unmount } = render(<VistaCotizacion id={inicial.id} casosUso={casos} />);
    await user.click(await screen.findByRole("button", { name: /Actualizar precios/i }));
    expect(
      screen.getByText(/Se recalculará con los precios actuales de tu catálogo/i),
    ).toBeInTheDocument();

    // Cancelar cierra diálogo sin llamar al API
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(actualizarPartidas).not.toHaveBeenCalled();

    // Confirmar reenvía las mismas partidas y pinta los nuevos totales del API
    await user.click(screen.getByRole("button", { name: /Actualizar precios/i }));
    await user.click(screen.getByRole("button", { name: "Confirmar recálculo" }));
    await waitFor(() => {
      expect(actualizarPartidas).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText("$5,800.00")).toBeInTheDocument();

    unmount();

    // Oculto en cotizaciones archivadas
    const archivada = { ...crearCotizacionCompleta(), archivada: true };
    render(
      <VistaCotizacion
        id={archivada.id}
        casosUso={crearCasos({ obtenerCotizacion: vi.fn(async () => exito(archivada)) })}
      />,
    );
    expect(await screen.findByText("Cotización archivada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Actualizar precios/i })).not.toBeInTheDocument();
  });
});
