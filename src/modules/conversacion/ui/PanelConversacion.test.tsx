import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exito, fallo, type ErrorAplicacion, type Result } from "@/shared/core/result";
import type { CasosUsoConversacion } from "../application/casosUso";
import type { ConversacionCotizacion, ResultadoMensaje, TurnoConversacion } from "../domain/modelos";
import { PanelConversacion, type PanelConversacionProps } from "./PanelConversacion";

const ID = "01JFA1234567890ABCDEFGHJKM";
const CARGA_A = "01JFA1234567890ABCDEFGHJKN";
const CARGA_B = "01JFA1234567890ABCDEFGHJKP";

type Cot = { readonly id: string };

function turno(n: number, extra: Partial<TurnoConversacion> = {}): TurnoConversacion {
  return {
    turno: n,
    texto: `Mensaje ${n}`,
    imagenes: 0,
    respuesta: `Respuesta ${n}`,
    cambios: { agregadas: [], actualizadas: [], eliminadas: [] },
    creadoEn: "2026-12-13T18:05:00Z",
    ...extra,
  };
}

function exitoTurno(n: number, cambios = { agregadas: ["p2"], actualizadas: ["p1"], eliminadas: [] }) {
  return exito<ResultadoMensaje<Cot>>({ cotizacion: { id: ID }, mensaje: turno(n, { cambios }) });
}

function casos(
  enviar: CasosUsoConversacion<Cot>["enviarMensaje"] = vi.fn(),
  listar: CasosUsoConversacion<Cot>["listarMensajes"] = vi.fn(async () => exito({ turnos: [], maximoTurnos: 30 })),
): CasosUsoConversacion<Cot> {
  return { subirImagen: vi.fn(), listarMensajes: listar, enviarMensaje: enviar };
}

function props(extra: Partial<PanelConversacionProps<Cot>> = {}): PanelConversacionProps<Cot> {
  return {
    cotizacionId: ID,
    idsPartidas: ["p1", "p2"],
    archivada: false,
    turnosIniciales: [],
    casosUso: casos(),
    preparador: { preparar: vi.fn() },
    cargasGateway: { subirImagen: vi.fn() },
    reconocedor: { disponible: false, iniciar: vi.fn(), detener: vi.fn() },
    puedeDeshacer: false,
    onTurnoAplicado: vi.fn(),
    onRecargarCotizacion: vi.fn(),
    onDeshacer: vi.fn(async () => false),
    ...extra,
  };
}

async function escribirYEnviar(texto: string) {
  await userEvent.type(screen.getByLabelText("Mensaje para el copiloto"), texto);
  await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
}

describe("PanelConversacion (FR-008-05 a 15)", () => {
  const crearOrig = URL.createObjectURL;
  const revocarOrig = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValueOnce("00000000-0000-4000-8000-000000000001")
      .mockReturnValueOnce("00000000-0000-4000-8000-000000000002")
      .mockReturnValue("00000000-0000-4000-8000-000000000003");
  });

  afterEach(() => {
    cleanup();
    URL.createObjectURL = crearOrig;
    URL.revokeObjectURL = revocarOrig;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sin turnos iniciales carga el historial y usa el máximo del servidor", async () => {
    let terminar!: (r: Result<ConversacionCotizacion>) => void;
    const listar = vi.fn(() => new Promise<Result<ConversacionCotizacion>>((r) => (terminar = r)));
    render(<PanelConversacion {...props({ turnosIniciales: undefined, casosUso: casos(vi.fn(), listar) })} />);

    expect(screen.getByText("Cargando conversación…")).toBeInTheDocument();
    expect(listar).toHaveBeenCalledWith(ID);
    await act(async () => terminar(exito({ turnos: [turno(1), turno(2)], maximoTurnos: 5 })));
    expect(screen.queryByText("Cargando conversación…")).not.toBeInTheDocument();
    expect(screen.getByText("Turno 2 de 5")).toBeInTheDocument();
    expect(screen.getByText("Respuesta 2")).toBeInTheDocument();
  });

  it("un máximo 0 del servidor cae al de la spec y un error deja la lista vacía", async () => {
    const { unmount } = render(
      <PanelConversacion
        {...props({
          turnosIniciales: undefined,
          casosUso: casos(vi.fn(), vi.fn(async () => exito({ turnos: [], maximoTurnos: 0 }))),
        })}
      />,
    );
    expect(await screen.findByText("Turno 0 de 30")).toBeInTheDocument();
    unmount();

    render(
      <PanelConversacion
        {...props({
          turnosIniciales: undefined,
          casosUso: casos(vi.fn(), vi.fn(async () => fallo<ConversacionCotizacion>({ codigo: "RED_NO_DISPONIBLE", mensaje: "x" }))),
        })}
      />,
    );
    expect(
      await screen.findByText("Pide ajustes, agrega piezas o sube fotos para actualizar la cotización."),
    ).toBeInTheDocument();
    expect(screen.getByText("Turno 0 de 30")).toBeInTheDocument();
  });

  it("si se desmonta antes de responder el historial, no lo aplica", async () => {
    let terminar!: (r: Result<ConversacionCotizacion>) => void;
    const listar = vi.fn(() => new Promise<Result<ConversacionCotizacion>>((r) => (terminar = r)));
    const errores = vi.spyOn(console, "error");
    const { unmount } = render(
      <PanelConversacion {...props({ turnosIniciales: undefined, casosUso: casos(vi.fn(), listar) })} />,
    );
    unmount();
    await act(async () => terminar(exito({ turnos: [turno(1)], maximoTurnos: 5 })));
    expect(errores).not.toHaveBeenCalled();
  });

  it("con turnos iniciales no consulta el historial y muestra cada turno", () => {
    const listar = vi.fn();
    render(
      <PanelConversacion
        {...props({
          casosUso: casos(vi.fn(), listar),
          turnosIniciales: [
            turno(1, { imagenes: 1, cambios: { agregadas: ["p2"], actualizadas: [], eliminadas: ["x"] } }),
            turno(2, { texto: "", creadoEn: "no-es-fecha" }),
          ],
        })}
      />,
    );
    expect(listar).not.toHaveBeenCalled();
    expect(screen.queryByText("Cargando conversación…")).not.toBeInTheDocument();
    expect(screen.getByText("1 imagen")).toBeInTheDocument();
    expect(screen.getByText("Agregó la partida 2")).toBeInTheDocument();
    expect(screen.getByText("Quitó una partida")).toBeInTheDocument();
    expect(screen.getAllByText(/^\d{2}:\d{2}/)).toHaveLength(1);
    expect(screen.queryByText("Mensaje 2")).not.toBeInTheDocument();
    expect(screen.getByText("Respuesta 2")).toBeInTheDocument();
    expect(screen.queryByText(/imagen/, { selector: "span" })).toHaveTextContent("1 imagen");
    const items = screen.getByRole("log").querySelectorAll("li");
    expect(items[1].querySelectorAll(".rounded-full")).toHaveLength(0);
  });

  it("al llegar al máximo de turnos bloquea el compositor", () => {
    render(<PanelConversacion {...props({ turnosIniciales: [turno(1), turno(2)], maximoTurnosInicial: 2 })} />);
    expect(
      screen.getByText("Esta cotización llegó al máximo de mensajes. Puedes seguir editando las partidas a mano."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Mensaje para el copiloto")).not.toBeInTheDocument();
  });

  it("un turno menos del máximo deja escribir", () => {
    render(<PanelConversacion {...props({ turnosIniciales: [turno(1)], maximoTurnosInicial: 2 })} />);
    expect(screen.getByLabelText("Mensaje para el copiloto")).toBeEnabled();
  });

  it("envía el texto con clave nueva, muestra el progreso y aplica el turno", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let terminar!: (r: Result<ResultadoMensaje<Cot>>) => void;
    const enviar = vi.fn(() => new Promise<Result<ResultadoMensaje<Cot>>>((r) => (terminar = r)));
    const onTurnoAplicado = vi.fn();
    const onAntesDeEnviar = vi.fn();
    render(<PanelConversacion {...props({ casosUso: casos(enviar), onTurnoAplicado, onAntesDeEnviar })} />);

    await escribirYEnviar("Agrega otra");
    expect(enviar).toHaveBeenCalledWith(ID, {
      texto: "Agrega otra",
      imagenes: [],
      idempotencyKey: "00000000-0000-4000-8000-000000000001",
    });
    expect(onAntesDeEnviar).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Leyendo tu mensaje…")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByText("Leyendo tu mensaje…")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("Actualizando partidas…")).toBeInTheDocument();

    await act(async () => terminar(exitoTurno(1)));
    expect(screen.queryByText("Actualizando partidas…")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Mensaje para el copiloto")).toHaveValue("");
    expect(onTurnoAplicado).toHaveBeenCalledWith({ id: ID }, ["p2", "p1"]);
    expect(screen.getByText("Turno 1 de 30")).toBeInTheDocument();
    expect(screen.getByText("Agregó la partida 2")).toBeInTheDocument();
    expect(screen.getByText("Cambió la partida 1")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(10_000));
    await escribirYEnviar("Otra");
    expect(enviar).toHaveBeenLastCalledWith(ID, expect.objectContaining({ idempotencyKey: "00000000-0000-4000-8000-000000000002" }));
    expect(screen.getByText("Leyendo tu mensaje…")).toBeInTheDocument();
  });

  it("con imágenes muestra la fase de revisión de imágenes", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const enviar = vi.fn(() => new Promise<Result<ResultadoMensaje<Cot>>>(() => {}));
    let n = 0;
    render(
      <PanelConversacion
        {...props({
          casosUso: casos(enviar),
          preparador: { preparar: vi.fn(async () => exito(new Blob([new Uint8Array([1])]))) },
          cargasGateway: { subirImagen: vi.fn(async () => exito({ id: `C${++n}` })) },
        })}
      />,
    );
    fireEvent.change(screen.getByLabelText("Seleccionar imágenes"), {
      target: { files: [new File([new Uint8Array([1])], "a.jpg", { type: "image/jpeg" })] },
    });
    await screen.findByText("Lista");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(enviar).toHaveBeenCalledWith(ID, expect.objectContaining({ texto: "", imagenes: ["C1"] }));
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText("Leyendo tu mensaje…")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("Revisando las imágenes…")).toBeInTheDocument();
  });

  it.each(["COPILOTO_NO_DISPONIBLE", "RED_NO_DISPONIBLE", "TIEMPO_AGOTADO"] as const)(
    "%s permite reintentar con la misma clave",
    async (codigo) => {
      const enviar = vi
        .fn()
        .mockResolvedValueOnce(fallo({ codigo, mensaje: "Falla temporal" }))
        .mockResolvedValueOnce(exitoTurno(1));
      render(<PanelConversacion {...props({ casosUso: casos(enviar) })} />);

      await escribirYEnviar("Hola");
      expect(await screen.findByText("Falla temporal")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
      await waitFor(() => expect(enviar).toHaveBeenCalledTimes(2));
      expect(enviar.mock.calls[1][1]).toEqual(enviar.mock.calls[0][1]);
      expect(await screen.findByText("Respuesta 1")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
    },
  );

  it("si el usuario cambia el mensaje tras un error recuperable, se usa una clave nueva y se oculta Reintentar", async () => {
    const enviar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Falla temporal" }))
      .mockResolvedValueOnce(exitoTurno(1));
    render(<PanelConversacion {...props({ casosUso: casos(enviar) })} />);

    await escribirYEnviar("Hola");
    await screen.findByRole("button", { name: "Reintentar" });
    await userEvent.type(screen.getByLabelText("Mensaje para el copiloto"), "!");
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(enviar.mock.calls[1][1]).toEqual({
      texto: "Hola!",
      imagenes: [],
      idempotencyKey: "00000000-0000-4000-8000-000000000002",
    });
  });

  it.each<[string, ErrorAplicacion, string]>([
    ["no recuperable", { codigo: "ERROR_INTERNO", mensaje: "Error 500" }, "Error 500"],
    ["contenido", { codigo: "CONTENIDO_NO_PERMITIDO", mensaje: "x" }, "La descripción contiene contenido no permitido."],
    ["límite", { codigo: "LIMITE_EXCEDIDO", mensaje: "x", reintentarEnSegundos: 61 }, "Llegaste al límite de mensajes por hora. Intenta en 2 min"],
    ["límite sin segundos", { codigo: "LIMITE_EXCEDIDO", mensaje: "x" }, "Llegaste al límite de mensajes por hora. Intenta en 1 min"],
    ["límite corto", { codigo: "LIMITE_EXCEDIDO", mensaje: "x", reintentarEnSegundos: 5 }, "Llegaste al límite de mensajes por hora. Intenta en 1 min"],
  ])("error %s sin Reintentar y con clave nueva al volver a enviar", async (_n, error, texto) => {
    const enviar = vi.fn().mockResolvedValueOnce(fallo(error)).mockResolvedValueOnce(exitoTurno(1));
    render(<PanelConversacion {...props({ casosUso: casos(enviar) })} />);

    await escribirYEnviar("Hola");
    expect(await screen.findByRole("alert")).toHaveTextContent(texto);
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Mensaje para el copiloto")).toHaveValue("Hola");

    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(enviar.mock.calls[1][1].idempotencyKey).toBe("00000000-0000-4000-8000-000000000002");
    expect(await screen.findByText("Respuesta 1")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("conversación llena bloquea sin alerta", async () => {
    const enviar = vi.fn().mockResolvedValueOnce(fallo({ codigo: "CONVERSACION_LLENA", mensaje: "Llena" }));
    render(<PanelConversacion {...props({ casosUso: casos(enviar) })} />);
    await escribirYEnviar("Hola");
    expect(
      await screen.findByText("Esta cotización llegó al máximo de mensajes. Puedes seguir editando las partidas a mano."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
  });

  it("imagen inválida marca la carga del mensaje, o la primera enviada si el mensaje no trae id", async () => {
    let n = 0;
    const ids = [CARGA_A, CARGA_B];
    const enviar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "IMAGEN_INVALIDA", mensaje: `La carga ${CARGA_B} venció` }))
      .mockResolvedValueOnce(fallo({ codigo: "IMAGEN_INVALIDA", mensaje: "Sin id" }));
    {
      render(
        <PanelConversacion
          {...props({
            casosUso: casos(enviar),
            preparador: { preparar: vi.fn(async () => exito(new Blob([new Uint8Array([1])]))) },
            cargasGateway: { subirImagen: vi.fn(async () => exito({ id: ids[n++] })) },
          })}
        />,
      );
      fireEvent.change(screen.getByLabelText("Seleccionar imágenes"), {
        target: {
          files: [
            new File([new Uint8Array([1])], "a.jpg", { type: "image/jpeg" }),
            new File([new Uint8Array([1])], "b.jpg", { type: "image/jpeg" }),
          ],
        },
      });
      await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(2));

      await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
      expect(await screen.findByText(`La carga ${CARGA_B} venció`)).toBeInTheDocument();
      expect(screen.getAllByText("Lista")).toHaveLength(1);
      expect(screen.getByRole("img", { name: "Imagen adjunta 1" }).closest("li")).toHaveTextContent("Lista");
      expect(screen.queryByRole("button", { name: "Reintentar", hidden: false })).toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
      expect(enviar.mock.calls[1][1].imagenes).toEqual([CARGA_A]);
      expect(await screen.findByText("Sin id")).toBeInTheDocument();
      expect(screen.getByRole("img", { name: "Imagen adjunta 1" }).closest("li")).toHaveTextContent(
        "Esta imagen ya no es válida; vuelve a adjuntarla",
      );
      expect(screen.getByRole("img", { name: "Imagen adjunta 2" }).closest("li")).toHaveTextContent("Lista");
    }
  });

  it("conflicto recarga cotización e historial y pide una clave nueva", async () => {
    const recargar = vi.fn(async () => {});
    const listar = vi.fn(async () => exito({ turnos: [turno(1)], maximoTurnos: 7 }));
    const enviar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "COTIZACION_EN_CONFLICTO", mensaje: "x" }))
      .mockResolvedValueOnce(exitoTurno(2));
    render(<PanelConversacion {...props({ casosUso: casos(enviar, listar), onRecargarCotizacion: recargar })} />);

    await escribirYEnviar("Hola");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La cotización cambió en otra pestaña. Revisa y vuelve a enviar.",
    );
    expect(recargar).toHaveBeenCalledTimes(1);
    expect(listar).toHaveBeenCalledWith(ID);
    expect(await screen.findByText("Turno 1 de 7")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(enviar.mock.calls[1][1].idempotencyKey).toBe("00000000-0000-4000-8000-000000000002");
  });

  it("conflicto con historial que falla conserva los turnos", async () => {
    const listar = vi.fn(async () => fallo<ConversacionCotizacion>({ codigo: "RED_NO_DISPONIBLE", mensaje: "x" }));
    const enviar = vi.fn().mockResolvedValueOnce(fallo({ codigo: "COTIZACION_EN_CONFLICTO", mensaje: "x" }));
    render(
      <PanelConversacion
        {...props({ casosUso: casos(enviar, listar), turnosIniciales: [turno(1)], maximoTurnosInicial: 9 })}
      />,
    );
    await escribirYEnviar("Hola");
    await screen.findByRole("alert");
    expect(screen.getByText("Turno 1 de 9")).toBeInTheDocument();
    expect(screen.getByText("Respuesta 1")).toBeInTheDocument();
  });

  it("deshacer muestra el aviso solo si se restauró, y se bloquea mientras deshace o envía", async () => {
    const onDeshacer = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const { rerender } = render(<PanelConversacion {...props({ puedeDeshacer: true, onDeshacer })} />);

    const boton = screen.getByRole("button", { name: "Deshacer cambios" });
    expect(boton).toBeEnabled();
    await userEvent.click(boton);
    expect(onDeshacer).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await userEvent.click(boton);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Restauramos las partidas anteriores. El mensaje queda en el historial.",
    );

    rerender(<PanelConversacion {...props({ puedeDeshacer: true, onDeshacer, deshaciendo: true })} />);
    expect(screen.getByRole("button", { name: "Restaurando…" })).toBeDisabled();
  });

  it("deshacer se bloquea mientras se envía un mensaje y desaparece si está archivada", async () => {
    const enviar = vi.fn(() => new Promise<Result<ResultadoMensaje<Cot>>>(() => {}));
    const { rerender } = render(<PanelConversacion {...props({ puedeDeshacer: true, casosUso: casos(enviar) })} />);
    await escribirYEnviar("Hola");
    expect(screen.getByRole("button", { name: "Deshacer cambios" })).toBeDisabled();

    rerender(<PanelConversacion {...props({ puedeDeshacer: true, archivada: true })} />);
    expect(screen.queryByRole("button", { name: /Deshacer/ })).not.toBeInTheDocument();
    rerender(<PanelConversacion {...props({ puedeDeshacer: false })} />);
    expect(screen.queryByRole("button", { name: /Deshacer/ })).not.toBeInTheDocument();
  });

  it("baja al final con turnos nuevos solo si el usuario estaba al final", async () => {
    const enviar = vi.fn().mockResolvedValueOnce(exitoTurno(1)).mockResolvedValueOnce(exitoTurno(2));
    render(<PanelConversacion {...props({ casosUso: casos(enviar) })} />);
    const lista = screen.getByRole("log");
    Object.defineProperty(lista, "scrollHeight", { configurable: true, value: 1000 });
    Object.defineProperty(lista, "clientHeight", { configurable: true, value: 300 });

    lista.scrollTop = 0;
    await escribirYEnviar("Uno");
    await screen.findByText("Respuesta 1");
    expect(lista.scrollTop).toBe(1000);

    lista.scrollTop = 661;
    fireEvent.scroll(lista);
    lista.scrollTop = 100;
    fireEvent.scroll(lista);
    await escribirYEnviar("Dos");
    await screen.findByText("Respuesta 2");
    expect(lista.scrollTop).toBe(100);
  });

  it("cerca del final (menos de 40 px) sigue bajando; justo a 40 px ya no", async () => {
    const enviar = vi.fn().mockResolvedValueOnce(exitoTurno(1)).mockResolvedValueOnce(exitoTurno(2));
    render(<PanelConversacion {...props({ casosUso: casos(enviar) })} />);
    const lista = screen.getByRole("log");
    Object.defineProperty(lista, "scrollHeight", { configurable: true, value: 1000 });
    Object.defineProperty(lista, "clientHeight", { configurable: true, value: 300 });

    lista.scrollTop = 661;
    fireEvent.scroll(lista);
    await escribirYEnviar("Uno");
    await screen.findByText("Respuesta 1");
    expect(lista.scrollTop).toBe(1000);

    lista.scrollTop = 660;
    fireEvent.scroll(lista);
    await escribirYEnviar("Dos");
    await screen.findByText("Respuesta 2");
    expect(lista.scrollTop).toBe(660);
  });
});
