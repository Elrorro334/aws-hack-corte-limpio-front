import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exito, fallo, type Result } from "@/shared/core/result";
import type {
  CallbacksReconocedorVoz,
  CargasGateway,
  PreparadorImagen,
  ReconocedorVoz,
} from "@/modules/conversacion";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";
import { FormularioDescripcion } from "./FormularioDescripcion";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const ID = "01JFA1234567890ABCDEFGHJKM";
const BLOB = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

function cotizacion(): Cotizacion {
  return {
    id: ID,
    estado: "borrador",
    cliente: null,
    descripcion: "x",
    partidas: [],
    totales: { subtotal: 0, ivaTasa: 0.16, iva: 0, total: 0, moneda: "MXN" },
    creadaEn: "2026-12-12T10:00:00Z",
    actualizadaEn: null,
  };
}

function casos(generarBorrador: CasosUsoCotizaciones["generarBorrador"]): CasosUsoCotizaciones {
  return {
    generarBorrador,
    obtenerCotizacion: vi.fn(),
    actualizarPartidas: vi.fn(),
    obtenerCatalogo: vi.fn(),
    listarCotizaciones: vi.fn(),
    cambiarArchivo: vi.fn(),
    buscarCotizaciones: vi.fn(),
    obtenerResumen: vi.fn(),
  };
}

function foto(nombre = "f.jpg"): File {
  return new File([new Uint8Array([0xff, 0xd8, 0xff])], nombre, { type: "image/jpeg" });
}

function voz() {
  let cbs: CallbacksReconocedorVoz | null = null;
  const reconocedor: ReconocedorVoz = {
    disponible: true,
    iniciar: vi.fn((c: CallbacksReconocedorVoz) => {
      cbs = c;
    }),
    detener: vi.fn(),
  };
  return {
    reconocedor,
    provisional: (texto: string) => cbs?.onResultado({ texto, esFinal: false }),
    final: (texto: string) => cbs?.onResultado({ texto, esFinal: true }),
    error: (codigo: string) => cbs?.onError(codigo),
  };
}

function cargasListas(): { preparadorImagen: PreparadorImagen; cargasGateway: CargasGateway } {
  let n = 0;
  return {
    preparadorImagen: { preparar: vi.fn(async () => exito(BLOB)) },
    cargasGateway: { subirImagen: vi.fn(async () => exito({ id: `C${++n}` })) },
  };
}

const area = () => screen.getByLabelText("Descripción del trabajo") as HTMLTextAreaElement;
const inputFotos = () => screen.getByLabelText("Seleccionar fotos del trabajo") as HTMLInputElement;

describe("FormularioDescripcion con imágenes y dictado (FR-008)", () => {
  const crearOrig = URL.createObjectURL;
  const revocarOrig = URL.revokeObjectURL;

  beforeEach(() => {
    pushMock.mockReset();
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

  it("muestra los estados de cada foto y envía solo con imágenes listas", async () => {
    let terminarPreparar!: (r: Result<Blob>) => void;
    let terminarSubir!: (r: Result<{ id: string }>) => void;
    const generar = vi.fn(async () => exito(cotizacion()));
    render(
      <FormularioDescripcion
        casosUso={casos(generar)}
        preparadorImagen={{ preparar: vi.fn(() => new Promise<Result<Blob>>((r) => (terminarPreparar = r))) }}
        cargasGateway={{ subirImagen: vi.fn(() => new Promise<Result<{ id: string }>>((r) => (terminarSubir = r))) }}
        reconocedorVoz={{ disponible: false, iniciar: vi.fn(), detener: vi.fn() }}
      />,
    );
    expect(screen.queryByRole("list", { name: "Imágenes adjuntas" })).not.toBeInTheDocument();

    fireEvent.change(inputFotos(), { target: { files: [foto()] } });
    expect(inputFotos().value).toBe("");
    expect(await screen.findByText("Preparando…")).toBeInTheDocument();
    expect(screen.queryByText("Subiendo…")).not.toBeInTheDocument();
    expect(screen.queryByText("Lista")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subiendo imágenes…" })).toBeDisabled();

    await act(async () => terminarPreparar(exito(BLOB)));
    expect(screen.getByText("Subiendo…")).toBeInTheDocument();
    expect(screen.queryByText("Preparando…")).not.toBeInTheDocument();

    await act(async () => terminarSubir(exito({ id: "C7" })));
    expect(screen.getByText("Lista")).toBeInTheDocument();
    expect(screen.queryByText("Subiendo…")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Imagen adjunta 1" })).toHaveAttribute("src", "blob:u-1");

    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(generar).toHaveBeenCalledWith(expect.objectContaining({ descripcion: "", imagenes: ["C7"] }));
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith(`/cotizaciones/${ID}`));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:u-1");
  });

  it("una foto con error muestra el mensaje y Reintentar vuelve a procesarla", async () => {
    const preparar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "IMAGEN_INVALIDA", mensaje: "Formato no admitido" }))
      .mockResolvedValueOnce(exito(BLOB));
    render(
      <FormularioDescripcion
        casosUso={casos(vi.fn())}
        preparadorImagen={{ preparar }}
        cargasGateway={{ subirImagen: vi.fn(async () => exito({ id: "C1" })) }}
        reconocedorVoz={{ disponible: false, iniciar: vi.fn(), detener: vi.fn() }}
      />,
    );
    fireEvent.change(inputFotos(), { target: { files: [foto()] } });
    expect(await screen.findByRole("alert")).toHaveTextContent("Formato no admitido");
    expect(screen.queryByText("Lista")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Lista")).toBeInTheDocument();
    expect(preparar).toHaveBeenCalledTimes(2);
  });

  it("numera las fotos, quita la elegida, y con 3 deshabilita adjuntar", async () => {
    render(
      <FormularioDescripcion
        casosUso={casos(vi.fn())}
        {...cargasListas()}
        reconocedorVoz={{ disponible: false, iniciar: vi.fn(), detener: vi.fn() }}
      />,
    );
    const adjuntar = screen.getByRole("button", { name: "Adjuntar imágenes" });
    const click = vi.spyOn(inputFotos(), "click");
    await userEvent.click(adjuntar);
    expect(click).toHaveBeenCalledTimes(1);

    fireEvent.change(inputFotos(), { target: { files: [foto(), foto()] } });
    await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(2));
    expect(adjuntar).toBeEnabled();
    expect(screen.getByRole("img", { name: "Imagen adjunta 2" })).toHaveAttribute("src", "blob:u-2");

    fireEvent.change(inputFotos(), { target: { files: [foto()] } });
    await waitFor(() => expect(screen.getAllByText("Lista")).toHaveLength(3));
    expect(adjuntar).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Quitar imagen 2" }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:u-2");
    expect(screen.queryByRole("img", { name: "Imagen adjunta 3" })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Imagen adjunta 2" })).toHaveAttribute("src", "blob:u-3");
    expect(adjuntar).toBeEnabled();

    fireEvent.change(inputFotos(), { target: { files: [foto(), foto()] } });
    expect(await screen.findByRole("status")).toHaveTextContent("Puedes adjuntar hasta 3 imágenes por mensaje");
  });

  it("adjuntar una foto borra el error local y un change sin archivos no lo borra", async () => {
    render(
      <FormularioDescripcion
        casosUso={casos(vi.fn())}
        {...cargasListas()}
        reconocedorVoz={{ disponible: false, iniciar: vi.fn(), detener: vi.fn() }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    const aviso = "Describe el trabajo que deseas cotizar antes de enviar.";
    expect(screen.getByText(aviso)).toBeInTheDocument();

    fireEvent.change(inputFotos(), { target: { files: null } });
    expect(screen.getByText(aviso)).toBeInTheDocument();

    fireEvent.change(inputFotos(), { target: { files: [foto()] } });
    expect(screen.queryByText(aviso)).not.toBeInTheDocument();
  });

  it("mientras genera bloquea adjuntar y dictar", async () => {
    window.localStorage.setItem("cl.avisoDictado", "1");
    const generar = vi.fn(() => new Promise<Result<Cotizacion>>(() => {}));
    render(
      <FormularioDescripcion casosUso={casos(generar)} {...cargasListas()} reconocedorVoz={voz().reconocedor} />,
    );
    await userEvent.type(area(), "Una ventana");
    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(screen.getByRole("button", { name: "Adjuntar imágenes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Dictar mensaje" })).toBeDisabled();
  });

  it("tras un error interno, reintentar y volver a enviar usan claves nuevas", async () => {
    const claves = ["00000000-0000-4000-8000-00000000000a", "00000000-0000-4000-8000-00000000000b"];
    vi.spyOn(globalThis.crypto, "randomUUID")
      .mockReturnValueOnce(claves[0] as `${string}-${string}-${string}-${string}-${string}`)
      .mockReturnValueOnce(claves[1] as `${string}-${string}-${string}-${string}-${string}`);
    const generar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "Falla" }))
      .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "Falla" }))
      .mockResolvedValueOnce(exito(cotizacion()));
    render(
      <FormularioDescripcion
        casosUso={casos(generar)}
        {...cargasListas()}
        reconocedorVoz={{ disponible: false, iniciar: vi.fn(), detener: vi.fn() }}
      />,
    );
    await userEvent.type(area(), "Una ventana");
    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    await userEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(generar).toHaveBeenCalledTimes(2));
    expect(generar.mock.calls[0][0].idempotencyKey).toBe(claves[0]);
    expect(generar.mock.calls[1][0].idempotencyKey).toBe(claves[1]);

    await userEvent.click(await screen.findByRole("button", { name: "Generar cotización" }));
    await waitFor(() => expect(generar).toHaveBeenCalledTimes(3));
    expect(generar.mock.calls[2][0].idempotencyKey).not.toBe(claves[1]);
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith(`/cotizaciones/${ID}`));
  });

  it("el reintento exitoso limpia las fotos y navega", async () => {
    const generar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Ocupado" }))
      .mockResolvedValueOnce(exito(cotizacion()));
    render(
      <FormularioDescripcion
        casosUso={casos(generar)}
        {...cargasListas()}
        reconocedorVoz={{ disponible: false, iniciar: vi.fn(), detener: vi.fn() }}
      />,
    );
    fireEvent.change(inputFotos(), { target: { files: [foto()] } });
    await screen.findByText("Lista");
    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    await userEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith(`/cotizaciones/${ID}`));
    expect(generar.mock.calls[1][0].imagenes).toEqual(["C1"]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:u-1");
  });

  it("el dictado muestra el provisional, inserta en el cursor y limpia errores", async () => {
    window.localStorage.setItem("cl.avisoDictado", "1");
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    const dictado = voz();
    const generar = vi.fn().mockResolvedValueOnce(fallo({ codigo: "DESCRIPCION_INVALIDA", mensaje: "No se entiende" }));
    render(<FormularioDescripcion casosUso={casos(generar)} {...cargasListas()} reconocedorVoz={dictado.reconocedor} />);

    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(screen.getByText("Describe el trabajo que deseas cotizar antes de enviar.")).toBeInTheDocument();

    const boton = screen.getByRole("button", { name: "Dictar mensaje" });
    expect(boton).toHaveTextContent("Dictar");
    expect(boton).toHaveClass("border", "bg-superficie", "min-h-[44px]");
    await userEvent.click(boton);
    expect(boton).toHaveTextContent("Escuchando…");
    expect(boton).toHaveAttribute("aria-pressed", "true");
    expect(boton).toHaveClass("bg-peligro", "text-superficie");
    expect(boton).not.toHaveClass("bg-superficie");

    act(() => dictado.provisional("dos vent"));
    expect(screen.getByText("dos vent")).toBeInTheDocument();
    act(() => dictado.final("dos ventanas"));
    expect(area().value).toContain("dos ventanas");
    expect(screen.queryByText("Describe el trabajo que deseas cotizar antes de enviar.")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(area());

    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByText("No se entiende")).toBeInTheDocument();
    await userEvent.click(boton);
    act(() => dictado.final("más"));
    expect(screen.queryByText("No se entiende")).not.toBeInTheDocument();
  });

  it("el dictado inserta en medio del texto y recorta al máximo", async () => {
    window.localStorage.setItem("cl.avisoDictado", "1");
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });
    const dictado = voz();
    render(<FormularioDescripcion casosUso={casos(vi.fn())} {...cargasListas()} reconocedorVoz={dictado.reconocedor} />);

    fireEvent.change(area(), { target: { value: "abcd" } });
    area().setSelectionRange(2, 2);
    const seleccion = vi.spyOn(area(), "setSelectionRange");
    await userEvent.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    act(() => dictado.final("XY"));
    const valor = area().value;
    expect(valor.startsWith("ab")).toBe(true);
    expect(valor.endsWith("cd")).toBe(true);
    expect(valor).toContain("XY");
    expect(seleccion).toHaveBeenCalledWith(valor.indexOf("cd"), valor.indexOf("cd"));

    fireEvent.change(area(), { target: { value: "a".repeat(1999) } });
    area().setSelectionRange(1999, 1999);
    await userEvent.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    act(() => dictado.final("XYZ"));
    expect(area().value).toHaveLength(2000);
  });

  it("un error de dictado se muestra como alerta y la primera vez pide el aviso", async () => {
    const dictado = voz();
    render(<FormularioDescripcion casosUso={casos(vi.fn())} {...cargasListas()} reconocedorVoz={dictado.reconocedor} />);
    await userEvent.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => dictado.error("no-speech"));
    expect(screen.getByRole("alert")).toHaveTextContent("No escuchamos nada. Intenta de nuevo");
  });

  it("cambiar el cliente después de un error lo limpia y escribir limpia el error local", async () => {
    const generar = vi.fn().mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "Falla" }));
    render(
      <FormularioDescripcion
        casosUso={casos(generar)}
        {...cargasListas()}
        reconocedorVoz={{ disponible: false, iniciar: vi.fn(), detener: vi.fn() }}
      />,
    );
    await userEvent.type(area(), "Una ventana");
    await userEvent.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByText("Falla")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Cliente"), "A");
    expect(screen.queryByText("Falla")).not.toBeInTheDocument();
  });
});
