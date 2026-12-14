import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CompartidoCotizacion } from "../domain/modelos";
import { DialogoCompartir, type DialogoCompartirProps } from "./DialogoCompartir";

function compartido(extra: Partial<CompartidoCotizacion> = {}): CompartidoCotizacion {
  return {
    token: "tok",
    ruta: "/c/tok",
    creadoEn: "2026-12-13T10:00:00Z",
    instantaneaEn: "2026-12-13T10:00:00Z",
    expiraEn: "2027-01-13T10:00:00Z",
    vistas: 0,
    desactualizado: false,
    plantillaMensaje: "Hola {cliente}, folio {folio} de {taller}: {enlace}",
    ...extra,
  };
}

function montar(extra: Partial<DialogoCompartirProps> = {}) {
  const props: DialogoCompartirProps = {
    compartido: compartido(),
    actualizado: false,
    cliente: "Ana",
    folio: "CL-1",
    taller: "Vidrios Sol",
    total: 1160,
    origenApp: "https://app.ejemplo.com//",
    onNuevoEnlace: vi.fn(async () => null),
    onRevocar: vi.fn(async () => false),
    onCerrar: vi.fn(),
    ...extra,
  };
  return { ...render(<DialogoCompartir {...props} />), props };
}

const mensaje = () => screen.getByLabelText("Mensaje para tu cliente") as HTMLTextAreaElement;

describe("DialogoCompartir", () => {
  const compartirOriginal = (navigator as { share?: unknown }).share;
  let escribir: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    escribir = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText: escribir }, configurable: true });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    Object.defineProperty(navigator, "share", { value: compartirOriginal, configurable: true });
  });

  it("arma el mensaje con el enlace sin diagonales repetidas y enfoca el texto", () => {
    montar();
    expect(mensaje().value).toBe("Hola Ana, folio CL-1 de Vidrios Sol: https://app.ejemplo.com/c/tok");
    expect(document.activeElement).toBe(mensaje());
  });

  it("recorta el mensaje inicial a 1000 caracteres", () => {
    montar({ compartido: compartido({ plantillaMensaje: "x".repeat(1200) }) });
    expect(mensaje().value).toHaveLength(1000);
  });

  it("copiar enlace y mensaje marca solo el botón usado y se reinicia a los 2 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    montar();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copiar enlace" })));
    expect(escribir).toHaveBeenCalledWith("https://app.ejemplo.com/c/tok");
    expect(screen.getByRole("button", { name: "Copiado" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar mensaje" })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1500));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copiar mensaje" })));
    expect(escribir).toHaveBeenLastCalledWith(mensaje().value);
    expect(screen.getByRole("button", { name: "Copiar enlace" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Copiado" })).toHaveLength(1);

    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole("button", { name: "Copiado" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(500));
    expect(screen.queryByRole("button", { name: "Copiado" })).not.toBeInTheDocument();
  });

  it("si copiar falla no marca nada y desmontar cancela el temporizador", async () => {
    escribir.mockRejectedValueOnce(new Error("denegado"));
    const { unmount } = montar();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copiar enlace" })));
    expect(screen.queryByRole("button", { name: "Copiado" })).not.toBeInTheDocument();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copiar mensaje" })));
    expect(screen.getByRole("button", { name: "Copiado" })).toBeInTheDocument();
    const limpiar = vi.spyOn(globalThis, "clearTimeout");
    escribir.mockRejectedValueOnce(new Error("denegado"));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copiado" })));
    expect(screen.queryByRole("button", { name: "Copiado" })).not.toBeInTheDocument();
    limpiar.mockClear();
    unmount();
    expect(limpiar).toHaveBeenCalled();
  });

  it("sin compartir nativo no muestra Más opciones", () => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    montar();
    expect(screen.queryByRole("button", { name: "Más opciones" })).not.toBeInTheDocument();
  });

  it("compartir nativo manda el texto sin el enlace y el enlace aparte", async () => {
    const share = vi.fn(async () => {});
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    montar();
    await userEvent.click(screen.getByRole("button", { name: "Más opciones" }));
    expect(share).toHaveBeenCalledWith({
      title: "Cotización CL-1",
      text: "Hola Ana, folio CL-1 de Vidrios Sol:",
      url: "https://app.ejemplo.com/c/tok",
    });

    share.mockRejectedValueOnce(new Error("cancelado"));
    await userEvent.click(screen.getByRole("button", { name: "Más opciones" }));
    expect(share).toHaveBeenCalledTimes(2);
  });

  it("Tab y Shift+Tab mantienen el foco dentro del diálogo; otras teclas no", () => {
    montar();
    const dialogo = screen.getByRole("dialog");
    const enfocables = Array.from(
      dialogo.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled])"),
    );
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];

    ultimo.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(primero);

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(ultimo);

    mensaje().focus();
    fireEvent.keyDown(document, { key: "Tab" });
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(mensaje());

    ultimo.focus();
    fireEvent.keyDown(document, { key: "a" });
    expect(document.activeElement).toBe(ultimo);
    primero.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: false });
    expect(document.activeElement).toBe(primero);
  });

  it("Escape cierra con el onCerrar más reciente", () => {
    const primero = vi.fn();
    const segundo = vi.fn();
    const { rerender, props } = montar({ onCerrar: primero });
    rerender(<DialogoCompartir {...props} onCerrar={segundo} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(segundo).toHaveBeenCalledTimes(1);
    expect(primero).not.toHaveBeenCalled();
  });

  it("generar enlace nuevo bloquea mientras procesa y actualiza el mensaje con los datos nuevos", async () => {
    let terminar!: (c: CompartidoCotizacion | null) => void;
    const onNuevoEnlace = vi.fn(() => new Promise<CompartidoCotizacion | null>((r) => (terminar = r)));
    montar({ onNuevoEnlace });
    await userEvent.click(screen.getByRole("button", { name: "Generar enlace nuevo" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar enlace nuevo" }));
    expect(screen.getByRole("button", { name: "Confirmar enlace nuevo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Generar enlace nuevo" })).toBeDisabled();

    await act(async () =>
      terminar(compartido({ ruta: "/c/nuevo", folio: "CL-9", plantillaMensaje: "{folio} {total} {enlace} {cliente}" })),
    );
    expect(mensaje().value).toMatch(/^CL-9 .*1,160.* https:\/\/app\.ejemplo\.com\/c\/nuevo Ana$/);
    expect(screen.getByText("Generamos un enlace nuevo y actualizamos el mensaje.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmar enlace nuevo" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generar enlace nuevo" })).toBeEnabled();
  });

  it("el enlace nuevo usa folio y total propios y recorta a 1000", async () => {
    const onNuevoEnlace = vi.fn(async () =>
      compartido({ ruta: "/c/n", folio: undefined, total: 5000, plantillaMensaje: "{folio} {total}" + "y".repeat(1200) }),
    );
    montar({ onNuevoEnlace });
    await userEvent.click(screen.getByRole("button", { name: "Generar enlace nuevo" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar enlace nuevo" }));
    expect(mensaje().value).toHaveLength(1000);
    expect(mensaje().value).toMatch(/^CL-1 .*5,000/);
  });

  it("si no se genera el enlace nuevo conserva el mensaje", async () => {
    montar();
    const antes = mensaje().value;
    await userEvent.click(screen.getByRole("button", { name: "Generar enlace nuevo" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar enlace nuevo" }));
    expect(mensaje().value).toBe(antes);
    expect(screen.queryByText("Generamos un enlace nuevo y actualizamos el mensaje.")).not.toBeInTheDocument();
  });

  it("revocar bloquea mientras procesa; si falla se queda abierto y si sale bien cierra", async () => {
    let terminar!: (ok: boolean) => void;
    const onRevocar = vi.fn(() => new Promise<boolean>((r) => (terminar = r)));
    const onCerrar = vi.fn();
    montar({ onRevocar, onCerrar });
    await userEvent.click(screen.getByRole("button", { name: "Dejar de compartir" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar dejar de compartir" }));
    expect(screen.getByRole("button", { name: "Confirmar dejar de compartir" })).toBeDisabled();

    await act(async () => terminar(false));
    expect(onCerrar).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Confirmar dejar de compartir" })).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: "Confirmar dejar de compartir" }));
    await act(async () => terminar(true));
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });
});
