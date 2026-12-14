import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { exito, fallo, type Result } from "@/shared/core/result";
import type { CasosUsoConversacion, ResultadoMensaje } from "@/modules/conversacion";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion, Partida } from "../domain/modelos";
import { VistaCotizacion } from "./VistaCotizacion";

const ID = "01JFA1234567890ABCDEFGHJKM";

function partida(id: string, extra: Partial<Partida> = {}): Partida {
  return {
    id,
    tipoPieza: "ventana_corrediza",
    anchoMm: 1500,
    altoMm: 1200,
    cantidad: 2,
    lineaAluminio: "linea_2",
    acabado: "natural",
    vidrio: "claro_6mm",
    notas: "Urgente",
    estado: "completa",
    preguntas: [],
    materialesFaltantes: [],
    areaVidrioM2: 3.6,
    metrosLinealesPerfil: 10.8,
    importe: 1000,
    ...extra,
  };
}

function cotizacion(partidas: Partida[]): Cotizacion {
  return {
    id: ID,
    estado: "borrador",
    cliente: null,
    descripcion: "2 ventanas",
    partidas,
    totales: { subtotal: 1000, ivaTasa: 0.16, iva: 160, total: 1160, moneda: "MXN" },
    creadaEn: "2026-12-12T10:00:00Z",
    actualizadaEn: null,
  };
}

const ORIGINAL = cotizacion([partida("p1")]);
const TRAS_TURNO = cotizacion([partida("p1", { anchoMm: 900 }), partida("p2", { tipoPieza: "ventana_fija" })]);

function casos(actualizarPartidas: CasosUsoCotizaciones["actualizarPartidas"] = vi.fn()): CasosUsoCotizaciones {
  return {
    generarBorrador: vi.fn(),
    obtenerCotizacion: vi.fn(async () => exito(ORIGINAL)),
    actualizarPartidas,
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(),
    cambiarArchivo: vi.fn(),
    buscarCotizaciones: vi.fn(),
    obtenerResumen: vi.fn(),
  };
}

function conversacion(
  enviar: CasosUsoConversacion<Cotizacion>["enviarMensaje"],
): CasosUsoConversacion<Cotizacion> {
  return {
    subirImagen: vi.fn(),
    listarMensajes: vi.fn(async () => exito({ turnos: [], maximoTurnos: 30 })),
    enviarMensaje: enviar,
  };
}

function respuesta(cot: Cotizacion, agregadas: string[], actualizadas: string[]) {
  return exito<ResultadoMensaje<Cotizacion>>({
    cotizacion: cot,
    mensaje: {
      turno: 1,
      texto: "x",
      imagenes: 0,
      respuesta: "Listo",
      cambios: { agregadas, actualizadas, eliminadas: [] },
      creadoEn: "2026-12-13T18:05:00Z",
    },
  });
}

const VOZ = { disponible: false, iniciar: vi.fn(), detener: vi.fn() };

async function enviarMensaje(texto: string) {
  await userEvent.type(screen.getByLabelText("Mensaje para el copiloto"), texto);
  await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
}

function tarjeta(id: string) {
  return document.getElementById(`partida-${id}`);
}

describe("VistaCotizacion con conversación (FR-008-10 a 14)", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sin conversación usa el diseño de tres columnas y no muestra el panel", async () => {
    const { container } = render(<VistaCotizacion id={ID} casosUso={casos()} />);
    await screen.findByText("2 ventanas");
    expect(screen.queryByLabelText("Mensaje para el copiloto")).not.toBeInTheDocument();
    expect(container.querySelector(".lg\\:grid-cols-3")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-2")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-1")).not.toBeNull();
    expect(screen.getByText("Solicitud original:").parentElement).toHaveTextContent("Solicitud original: 2 ventanas");
  });

  it("con conversación usa el diseño con panel lateral", async () => {
    const { container } = render(
      <VistaCotizacion
        id={ID}
        casosUso={casos()}
        habilitarConversacion
        casosUsoConversacion={conversacion(vi.fn())}
        reconocedorVoz={VOZ}
        turnosIniciales={[]}
      />,
    );
    await screen.findByLabelText("Mensaje para el copiloto");
    expect(container.querySelector(".lg\\:grid-cols-\\[1fr_380px\\]")).not.toBeNull();
    expect(container.querySelector(".lg\\:grid-cols-3")).toBeNull();
    expect(container.querySelector(".lg\\:col-span-2")).toBeNull();
    expect(container.querySelector(".lg\\:col-span-1")).toBeNull();
  });

  it("los casos de uso de conversación activan el panel aunque no se habilite", async () => {
    render(
      <VistaCotizacion
        id={ID}
        casosUso={casos()}
        casosUsoConversacion={conversacion(vi.fn())}
        reconocedorVoz={VOZ}
        turnosIniciales={[]}
      />,
    );
    expect(await screen.findByLabelText("Mensaje para el copiloto")).toBeInTheDocument();
  });

  it("resalta las partidas del turno por 3 s y un turno nuevo reinicia el tiempo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const enviar = vi
      .fn()
      .mockResolvedValueOnce(respuesta(TRAS_TURNO, ["p2"], ["p1"]))
      .mockResolvedValueOnce(respuesta(TRAS_TURNO, [], ["p1"]))
      .mockResolvedValueOnce(respuesta(TRAS_TURNO, [], []));
    render(
      <VistaCotizacion
        id={ID}
        casosUso={casos()}
        casosUsoConversacion={conversacion(enviar)}
        reconocedorVoz={VOZ}
        turnosIniciales={[]}
      />,
    );
    await screen.findByLabelText("Mensaje para el copiloto");

    await enviarMensaje("Agrega una fija");
    await waitFor(() => expect(tarjeta("p2")).toHaveAttribute("data-resaltada", "true"));
    expect(tarjeta("p1")).toHaveAttribute("data-resaltada", "true");

    act(() => vi.advanceTimersByTime(2000));
    await enviarMensaje("Ajusta");
    await waitFor(() => expect(tarjeta("p2")).not.toHaveAttribute("data-resaltada"));
    expect(tarjeta("p1")).toHaveAttribute("data-resaltada", "true");

    act(() => vi.advanceTimersByTime(2000));
    expect(tarjeta("p1")).toHaveAttribute("data-resaltada", "true");

    await enviarMensaje("Nada");
    await screen.findAllByText("Listo");
    expect(tarjeta("p1")).toHaveAttribute("data-resaltada", "true");
    act(() => vi.advanceTimersByTime(1000));
    expect(tarjeta("p1")).not.toHaveAttribute("data-resaltada");
  });

  it("al desmontar cancela el temporizador del resaltado", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const limpiar = vi.spyOn(globalThis, "clearTimeout");
    const enviar = vi.fn().mockResolvedValueOnce(respuesta(TRAS_TURNO, ["p2"], []));
    const { unmount } = render(
      <VistaCotizacion
        id={ID}
        casosUso={casos()}
        casosUsoConversacion={conversacion(enviar)}
        reconocedorVoz={VOZ}
        turnosIniciales={[]}
      />,
    );
    await screen.findByLabelText("Mensaje para el copiloto");
    await enviarMensaje("Agrega");
    await waitFor(() => expect(tarjeta("p2")).toHaveAttribute("data-resaltada", "true"));
    limpiar.mockClear();
    unmount();
    expect(limpiar).toHaveBeenCalled();
  });

  it("deshacer restaura las partidas previas al turno con todos sus campos", async () => {
    const actualizar = vi.fn(async () => exito(ORIGINAL));
    const enviar = vi.fn().mockResolvedValueOnce(respuesta(TRAS_TURNO, ["p2"], ["p1"]));
    render(
      <VistaCotizacion
        id={ID}
        casosUso={casos(actualizar)}
        casosUsoConversacion={conversacion(enviar)}
        reconocedorVoz={VOZ}
        turnosIniciales={[]}
      />,
    );
    await screen.findByLabelText("Mensaje para el copiloto");
    expect(screen.queryByRole("button", { name: "Deshacer cambios" })).not.toBeInTheDocument();

    await enviarMensaje("Agrega");
    await waitFor(() => expect(tarjeta("p2")).not.toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Deshacer cambios" }));

    expect(actualizar).toHaveBeenCalledWith(ID, [
      {
        id: "p1",
        tipoPieza: "ventana_corrediza",
        anchoMm: 1500,
        altoMm: 1200,
        cantidad: 2,
        lineaAluminio: "linea_2",
        acabado: "natural",
        vidrio: "claro_6mm",
        notas: "Urgente",
      },
    ]);
    expect(await screen.findByText("Restauramos las partidas anteriores. El mensaje queda en el historial.")).toBeInTheDocument();
    await waitFor(() => expect(tarjeta("p2")).toBeNull());
    expect(screen.queryByRole("button", { name: "Deshacer cambios" })).not.toBeInTheDocument();
  });

  it("si deshacer falla conserva las partidas y el botón", async () => {
    let terminar!: (r: Result<Cotizacion>) => void;
    const actualizar = vi.fn(() => new Promise<Result<Cotizacion>>((r) => (terminar = r)));
    const enviar = vi.fn().mockResolvedValueOnce(respuesta(TRAS_TURNO, ["p2"], []));
    render(
      <VistaCotizacion
        id={ID}
        casosUso={casos(actualizar)}
        casosUsoConversacion={conversacion(enviar)}
        reconocedorVoz={VOZ}
        turnosIniciales={[]}
      />,
    );
    await screen.findByLabelText("Mensaje para el copiloto");
    await enviarMensaje("Agrega");
    await waitFor(() => expect(tarjeta("p2")).not.toBeNull());

    await userEvent.click(screen.getByRole("button", { name: "Deshacer cambios" }));
    expect(screen.getByRole("button", { name: "Restaurando…" })).toBeDisabled();
    await act(async () => terminar(fallo({ codigo: "ERROR_INTERNO", mensaje: "No se pudo" })));

    expect(screen.getByRole("button", { name: "Deshacer cambios" })).toBeEnabled();
    expect(tarjeta("p2")).not.toBeNull();
    expect(screen.queryByText("Restauramos las partidas anteriores. El mensaje queda en el historial.")).not.toBeInTheDocument();
  });
});
