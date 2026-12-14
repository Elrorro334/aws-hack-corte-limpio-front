import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exito, type Result } from "@/shared/core/result";
import type {
  CallbacksReconocedorVoz,
  CargasGateway,
  PreparadorImagen,
  ReconocedorVoz,
} from "../application/puertos";
import { CLAVE_AVISO_DICTADO } from "../domain/reglas";
import { Compositor, type CompositorProps } from "./Compositor";

const BLOB = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

function foto(nombre = "f.jpg"): File {
  return new File([new Uint8Array([0xff, 0xd8, 0xff])], nombre, { type: "image/jpeg" });
}

function voz(disponible = true) {
  let cbs: CallbacksReconocedorVoz | null = null;
  const reconocedor: ReconocedorVoz = {
    disponible,
    iniciar: vi.fn((c: CallbacksReconocedorVoz) => {
      cbs = c;
    }),
    detener: vi.fn(),
  };
  return { reconocedor, final: (texto: string) => cbs?.onResultado({ texto, esFinal: true }) };
}

function gatewayListo(): { preparador: PreparadorImagen; cargasGateway: CargasGateway } {
  let n = 0;
  return {
    preparador: { preparar: vi.fn(async () => exito(BLOB)) },
    cargasGateway: { subirImagen: vi.fn(async () => exito({ id: `C${++n}` })) },
  };
}

function montar(props: Partial<CompositorProps> = {}) {
  const base: CompositorProps = {
    texto: "",
    onCambiarTexto: vi.fn(),
    onEnviar: vi.fn(),
    ...gatewayListo(),
    reconocedor: voz(false).reconocedor,
    ...props,
  };
  const vista = render(<Compositor {...base} />);
  return { ...vista, props: base, rerender: (p: Partial<CompositorProps>) => vista.rerender(<Compositor {...base} {...p} />) };
}

function botonEnviar() {
  return screen.getByRole("button", { name: /Enviar|Subiendo imágenes/ });
}

describe("Compositor (FR-008-01 a 04, 16 a 19)", () => {
  const crearOrig = URL.createObjectURL;
  const revocarOrig = URL.revokeObjectURL;

  beforeEach(() => {
    window.localStorage.clear();
    let s = 0;
    URL.createObjectURL = vi.fn(() => `blob:u-${++s}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    URL.createObjectURL = crearOrig;
    URL.revokeObjectURL = revocarOrig;
    vi.restoreAllMocks();
  });

  it("textos por omisión y sin lista de imágenes ni contador", () => {
    montar();
    const area = screen.getByLabelText("Mensaje para el copiloto");
    expect(area).toHaveAttribute("placeholder", "Escribe o dicta lo que deseas cotizar o ajustar…");
    expect(area).toHaveAttribute("maxLength", "2000");
    expect(screen.queryByRole("list", { name: "Imágenes adjuntas" })).not.toBeInTheDocument();
    expect(screen.queryByText(/\/ 2000/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Tomar foto" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dictar mensaje" })).not.toBeInTheDocument();
  });

  it("etiquetas personalizadas", () => {
    montar({ etiquetaEnviar: "Generar", etiquetaArea: "Descripción", placeholder: "Escribe aquí", texto: "x" });
    expect(screen.getByLabelText("Descripción")).toHaveAttribute("placeholder", "Escribe aquí");
    expect(screen.getByRole("button", { name: "Generar" })).toBeEnabled();
  });

  it("el contador aparece desde 1800 caracteres", () => {
    const { rerender } = montar({ texto: "a".repeat(1799) });
    expect(screen.queryByText(/\/ 2000/)).not.toBeInTheDocument();
    rerender({ texto: "a".repeat(1800) });
    expect(screen.getByText("1800 / 2000")).toBeInTheDocument();
  });

  it("habilita enviar solo con contenido y dentro del límite", async () => {
    const onEnviar = vi.fn();
    const { rerender } = montar({ texto: "   ", onEnviar });
    expect(botonEnviar()).toBeDisabled();
    fireEvent.keyDown(screen.getByLabelText("Mensaje para el copiloto"), { key: "Enter" });
    expect(onEnviar).not.toHaveBeenCalled();

    rerender({ texto: "a".repeat(2000), onEnviar });
    expect(botonEnviar()).toBeEnabled();

    rerender({ texto: "a".repeat(2001), onEnviar });
    expect(botonEnviar()).toBeDisabled();

    rerender({ texto: "hola", onEnviar });
    await userEvent.click(botonEnviar());
    expect(onEnviar).toHaveBeenCalledWith(
      expect.objectContaining({ texto: "hola", imagenes: [], limpiarImagenes: expect.any(Function) }),
    );
  });

  it.each([
    ["deshabilitado", { deshabilitado: true }],
    ["enviando", { enviando: true }],
  ])("%s bloquea enviar, el área, adjuntar y dictar", async (_nombre, extra) => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const onEnviar = vi.fn();
    montar({ texto: "hola", onEnviar, reconocedor: voz(true).reconocedor, ...extra });
    expect(screen.getByLabelText("Mensaje para el copiloto")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Adjuntar imágenes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Dictar mensaje" })).toBeDisabled();
    fireEvent.keyDown(screen.getByLabelText("Mensaje para el copiloto"), { key: "Enter" });
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it("muestra preparando y subiendo, y deshabilita enviar mientras sube", async () => {
    let terminarPreparar!: (r: Result<Blob>) => void;
    let terminarSubir!: (r: Result<{ id: string }>) => void;
    const preparador: PreparadorImagen = {
      preparar: vi.fn(() => new Promise<Result<Blob>>((r) => (terminarPreparar = r))),
    };
    const cargasGateway: CargasGateway = {
      subirImagen: vi.fn(() => new Promise<Result<{ id: string }>>((r) => (terminarSubir = r))),
    };
    const onEnviar = vi.fn();
    montar({ texto: "hola", preparador, cargasGateway, onEnviar });

    fireEvent.change(screen.getByLabelText("Seleccionar imágenes"), { target: { files: [foto()] } });
    expect(await screen.findByText("Preparando…")).toBeInTheDocument();
    expect(screen.queryByText("Subiendo…")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subiendo imágenes…" })).toBeDisabled();

    await act(async () => terminarPreparar(exito(BLOB)));
    expect(screen.getByText("Subiendo…")).toBeInTheDocument();
    expect(screen.queryByText("Preparando…")).not.toBeInTheDocument();
    expect(screen.queryByText("Lista")).not.toBeInTheDocument();

    await act(async () => terminarSubir(exito({ id: "C9" })));
    expect(screen.getByText("Lista")).toBeInTheDocument();
    expect(screen.queryByText("Subiendo…")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onEnviar).toHaveBeenCalledWith(expect.objectContaining({ imagenes: ["C9"] }));
  });

  it("numera cada imagen, quita la elegida y avisa del cambio", async () => {
    const onContenidoCambiado = vi.fn();
    montar({ onContenidoCambiado });
    fireEvent.change(screen.getByLabelText("Seleccionar imágenes"), {
      target: { files: [foto("a.jpg"), foto("b.jpg")] },
    });
    expect(onContenidoCambiado).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(2));
    expect(screen.getByRole("img", { name: "Imagen adjunta 1" })).toHaveAttribute("src", "blob:u-1");
    expect(screen.getByRole("img", { name: "Imagen adjunta 2" })).toHaveAttribute("src", "blob:u-2");

    await userEvent.click(screen.getByRole("button", { name: "Quitar imagen 2" }));
    expect(onContenidoCambiado).toHaveBeenCalledTimes(2);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:u-2");
    expect(screen.queryByRole("img", { name: "Imagen adjunta 2" })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Imagen adjunta 1" })).toHaveAttribute("src", "blob:u-1");
  });

  it("solo con imágenes se puede enviar y se excluye la que el servidor rechazó", async () => {
    const onEnviar = vi.fn();
    const { rerender } = montar({ onEnviar });
    fireEvent.change(screen.getByLabelText("Seleccionar imágenes"), {
      target: { files: [foto("a.jpg"), foto("b.jpg")] },
    });
    await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(2));
    expect(botonEnviar()).toBeEnabled();

    rerender({ onEnviar, imagenInvalidaId: "C2" });
    expect(screen.getAllByText("Lista")).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent("Esta imagen ya no es válida; vuelve a adjuntarla");
    await userEvent.click(botonEnviar());
    expect(onEnviar).toHaveBeenCalledWith(expect.objectContaining({ imagenes: ["C1"] }));
  });

  it("con 3 imágenes deshabilita adjuntar; sin archivos no hace nada y limpia el input", async () => {
    const onContenidoCambiado = vi.fn();
    montar({ onContenidoCambiado });
    const input = screen.getByLabelText("Seleccionar imágenes") as HTMLInputElement;
    const adjuntar = screen.getByRole("button", { name: "Adjuntar imágenes" });
    const click = vi.spyOn(input, "click");

    await userEvent.click(adjuntar);
    expect(click).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { files: [foto(), foto()] } });
    await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(2));
    expect(adjuntar).toBeEnabled();
    expect(input.value).toBe("");

    fireEvent.change(input, { target: { files: [foto()] } });
    await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(3));
    expect(adjuntar).toBeDisabled();

    fireEvent.change(input, { target: { files: null } });
    expect(onContenidoCambiado).toHaveBeenCalledTimes(2);
  });

  it("escribir notifica el texto y el cambio de contenido", () => {
    const onCambiarTexto = vi.fn();
    const onContenidoCambiado = vi.fn();
    montar({ onCambiarTexto, onContenidoCambiado });
    fireEvent.change(screen.getByLabelText("Mensaje para el copiloto"), { target: { value: "nuevo" } });
    expect(onCambiarTexto).toHaveBeenCalledWith("nuevo");
    expect(onContenidoCambiado).toHaveBeenCalledTimes(1);
  });

  it("el dictado inserta en el cursor, recorta a 2000 y vuelve a enfocar", async () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const raf = vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    const dictado = voz(true);
    const onCambiarTexto = vi.fn();
    const onContenidoCambiado = vi.fn();
    montar({ texto: "abcd", onCambiarTexto, onContenidoCambiado, reconocedor: dictado.reconocedor });
    const area = screen.getByLabelText("Mensaje para el copiloto") as HTMLTextAreaElement;
    area.setSelectionRange(2, 2);
    const seleccion = vi.spyOn(area, "setSelectionRange");

    await userEvent.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    act(() => dictado.final("XY"));

    const nuevo = vi.mocked(onCambiarTexto).mock.calls[0][0] as string;
    expect(nuevo.startsWith("ab")).toBe(true);
    expect(nuevo).toContain("XY");
    expect(nuevo.endsWith("cd")).toBe(true);
    expect(onContenidoCambiado).toHaveBeenCalledTimes(1);
    expect(raf).toHaveBeenCalled();
    expect(document.activeElement).toBe(area);
    const posicion = nuevo.indexOf("cd");
    expect(seleccion).toHaveBeenCalledWith(posicion, posicion);
  });

  it("el dictado sin selección agrega al final y recorta a 2000", async () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation(() => 0);
    const dictado = voz(true);
    const onCambiarTexto = vi.fn();
    montar({ texto: "a".repeat(1999), onCambiarTexto, reconocedor: dictado.reconocedor });
    const area = screen.getByLabelText("Mensaje para el copiloto") as HTMLTextAreaElement;
    area.setSelectionRange(1999, 1999);

    await userEvent.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    act(() => dictado.final("XYZ"));

    const nuevo = vi.mocked(onCambiarTexto).mock.calls[0][0] as string;
    expect(nuevo).toHaveLength(2000);
    expect(nuevo.startsWith("a".repeat(1999))).toBe(true);
  });

  it("el botón de dictado cambia de texto y estilo mientras escucha", async () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    montar({ reconocedor: voz(true).reconocedor });
    const boton = screen.getByRole("button", { name: "Dictar mensaje" });
    expect(boton).toHaveTextContent("Dictar");
    expect(boton).toHaveAttribute("aria-pressed", "false");
    expect(boton).toHaveClass("border", "bg-superficie");
    expect(boton).not.toHaveClass("bg-peligro");

    await userEvent.click(boton);
    expect(boton).toHaveTextContent("Escuchando…");
    expect(boton).toHaveAttribute("aria-pressed", "true");
    expect(boton).toHaveClass("bg-peligro", "text-superficie", "min-h-[44px]");
    expect(boton).not.toHaveClass("bg-superficie");
  });

  it("en táctil por puntero grueso muestra cámara, sus bloqueos y Enter no envía", async () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn((consulta: string) => ({
      matches: consulta === "(pointer: coarse)",
    })) as unknown as typeof window.matchMedia;
    try {
      const onEnviar = vi.fn();
      const onContenidoCambiado = vi.fn();
      const { rerender } = montar({ texto: "hola", onEnviar, onContenidoCambiado });
      const camara = screen.getByLabelText("Tomar foto con cámara") as HTMLInputElement;
      const boton = screen.getByRole("button", { name: "Tomar foto" });
      const click = vi.spyOn(camara, "click");

      fireEvent.keyDown(screen.getByLabelText("Mensaje para el copiloto"), { key: "Enter" });
      expect(onEnviar).not.toHaveBeenCalled();

      await userEvent.click(boton);
      expect(click).toHaveBeenCalledTimes(1);

      fireEvent.change(camara, { target: { files: [foto()] } });
      expect(onContenidoCambiado).toHaveBeenCalledTimes(1);
      expect(camara.value).toBe("");
      await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(1));

      fireEvent.change(camara, { target: { files: null } });
      expect(onContenidoCambiado).toHaveBeenCalledTimes(1);

      fireEvent.change(camara, { target: { files: [foto(), foto()] } });
      await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(3));
      expect(screen.getByRole("button", { name: "Tomar foto" })).toBeDisabled();

      rerender({ texto: "hola", onEnviar, onContenidoCambiado, enviando: true });
      expect(screen.getByRole("button", { name: "Tomar foto" })).toBeDisabled();
    } finally {
      window.matchMedia = original;
    }
  });

  it.each([
    ["deshabilitado", { deshabilitado: true }],
    ["enviando", { enviando: true }],
  ])("en táctil, %s bloquea la cámara", (_n, extra) => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn(() => ({ matches: true })) as unknown as typeof window.matchMedia;
    try {
      montar(extra);
      expect(screen.getByRole("button", { name: "Tomar foto" })).toBeDisabled();
    } finally {
      window.matchMedia = original;
    }
  });

  it("en escritorio sin puntos táctiles no muestra cámara y Enter envía", () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia;
    const puntos = navigator.maxTouchPoints;
    Object.defineProperty(navigator, "maxTouchPoints", { value: 0, configurable: true });
    try {
      const onEnviar = vi.fn();
      montar({ texto: "hola", onEnviar });
      expect(screen.queryByRole("button", { name: "Tomar foto" })).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Tomar foto con cámara")).not.toBeInTheDocument();
      fireEvent.keyDown(screen.getByLabelText("Mensaje para el copiloto"), { key: "Enter" });
      expect(onEnviar).toHaveBeenCalledTimes(1);
      fireEvent.keyDown(screen.getByLabelText("Mensaje para el copiloto"), { key: "a" });
      expect(onEnviar).toHaveBeenCalledTimes(1);
    } finally {
      window.matchMedia = original;
      Object.defineProperty(navigator, "maxTouchPoints", { value: puntos, configurable: true });
    }
  });
});
