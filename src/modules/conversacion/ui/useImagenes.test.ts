import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exito, fallo, type Result } from "@/shared/core/result";
import type { CargasGateway, PreparadorImagen } from "../application/puertos";
import { useImagenes } from "./useImagenes";

interface Diferido<T> {
  readonly promesa: Promise<T>;
  resolver: (valor: T) => void;
}

function diferido<T>(): Diferido<T> {
  let resolver!: (valor: T) => void;
  const promesa = new Promise<T>((r) => {
    resolver = r;
  });
  return { promesa, resolver };
}

function archivo(nombre: string): File {
  return new File([new Uint8Array([0xff, 0xd8, 0xff])], nombre, { type: "image/jpeg" });
}

const BLOB = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });

describe("useImagenes (FR-008-01 a 04)", () => {
  const crearOrig = URL.createObjectURL;
  const revocarOrig = URL.revokeObjectURL;
  let secuencia = 0;

  beforeEach(() => {
    secuencia = 0;
    URL.createObjectURL = vi.fn(() => `blob:url-${++secuencia}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    URL.createObjectURL = crearOrig;
    URL.revokeObjectURL = revocarOrig;
    vi.restoreAllMocks();
  });

  it("recorre preparando, subiendo y lista solo en la imagen que corresponde", async () => {
    const preparaciones = [diferido<Result<Blob>>(), diferido<Result<Blob>>()];
    const subidas = [diferido<Result<{ id: string }>>(), diferido<Result<{ id: string }>>()];
    let p = 0;
    let s = 0;
    const preparador: PreparadorImagen = { preparar: vi.fn(() => preparaciones[p++].promesa) };
    const cargasGateway: CargasGateway = { subirImagen: vi.fn(() => subidas[s++].promesa) };

    const { result } = renderHook(() => useImagenes({ preparador, cargasGateway }));
    expect(result.current.imagenes).toEqual([]);
    expect(result.current.subiendo).toBe(false);
    expect(result.current.idsListos).toEqual([]);

    act(() => result.current.agregarArchivos([archivo("a.jpg"), archivo("b.jpg")]));
    expect(result.current.imagenes.map((i) => i.estado)).toEqual(["preparando", "preparando"]);
    expect(result.current.imagenes.map((i) => i.previewUrl)).toEqual(["blob:url-1", "blob:url-2"]);
    expect(result.current.subiendo).toBe(true);

    await act(async () => preparaciones[0].resolver(exito(BLOB)));
    expect(result.current.imagenes.map((i) => i.estado)).toEqual(["subiendo", "preparando"]);
    expect(result.current.subiendo).toBe(true);
    expect(cargasGateway.subirImagen).toHaveBeenCalledWith(BLOB, "foto.jpg");

    await act(async () => preparaciones[1].resolver(fallo({ codigo: "IMAGEN_INVALIDA", mensaje: "Rota" })));
    expect(result.current.imagenes.map((i) => i.estado)).toEqual(["subiendo", "error"]);
    expect(result.current.imagenes[1].error).toBe("Rota");
    expect(result.current.imagenes[0].error).toBeUndefined();

    await act(async () => subidas[0].resolver(exito({ id: "C1" })));
    expect(result.current.imagenes.map((i) => i.estado)).toEqual(["lista", "error"]);
    expect(result.current.imagenes[0].cargaId).toBe("C1");
    expect(result.current.imagenes[1].cargaId).toBeUndefined();
    expect(result.current.subiendo).toBe(false);
    expect(result.current.idsListos).toEqual(["C1"]);

    preparaciones.push(diferido<Result<Blob>>());
    act(() => result.current.reintentarImagen(result.current.imagenes[1].localId));
    expect(result.current.imagenes.map((i) => i.estado)).toEqual(["lista", "preparando"]);
    expect(result.current.imagenes[1].error).toBeUndefined();
    expect(preparador.preparar).toHaveBeenLastCalledWith(result.current.imagenes[1].archivoOriginal);

    await act(async () => preparaciones[2].resolver(exito(BLOB)));
    await act(async () => subidas[1].resolver(fallo({ codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Sin red" })));
    expect(result.current.imagenes.map((i) => i.estado)).toEqual(["lista", "error"]);
    expect(result.current.imagenes[1].error).toBe("Sin red");
    expect(result.current.imagenes[0].estado).toBe("lista");
    expect(result.current.idsListos).toEqual(["C1"]);
  });

  it("reintentar un id desconocido no procesa nada", async () => {
    const preparador: PreparadorImagen = { preparar: vi.fn(async () => exito(BLOB)) };
    const cargasGateway: CargasGateway = { subirImagen: vi.fn(async () => exito({ id: "C1" })) };
    const { result } = renderHook(() => useImagenes({ preparador, cargasGateway }));

    act(() => result.current.agregarArchivos([archivo("a.jpg")]));
    await waitFor(() => expect(result.current.idsListos).toEqual(["C1"]));

    act(() => result.current.reintentarImagen("no-existe"));
    expect(preparador.preparar).toHaveBeenCalledTimes(1);
    expect(result.current.imagenes[0].estado).toBe("lista");
  });

  it("limita a 3 por mensaje, avisa y no agrega cuando ya no hay lugar", () => {
    const preparador: PreparadorImagen = { preparar: vi.fn(() => new Promise<Result<Blob>>(() => {})) };
    const cargasGateway: CargasGateway = { subirImagen: vi.fn() };
    const { result } = renderHook(() => useImagenes({ preparador, cargasGateway }));

    act(() => result.current.agregarArchivos([archivo("a.jpg"), archivo("b.jpg")]));
    expect(result.current.avisoLimite).toBeNull();
    expect(result.current.imagenes).toHaveLength(2);

    act(() => result.current.agregarArchivos([archivo("c.jpg")]));
    expect(result.current.avisoLimite).toBeNull();
    expect(result.current.imagenes).toHaveLength(3);

    act(() => result.current.agregarArchivos([archivo("d.jpg")]));
    expect(result.current.avisoLimite).toBe("Puedes adjuntar hasta 3 imágenes por mensaje");
    expect(result.current.imagenes).toHaveLength(3);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(3);
    expect(preparador.preparar).toHaveBeenCalledTimes(3);

    act(() => result.current.agregarArchivos([]));
    expect(result.current.avisoLimite).toBe("Puedes adjuntar hasta 3 imágenes por mensaje");
  });

  it("con 1 lugar libre toma el primero de varios y avisa", () => {
    const preparador: PreparadorImagen = { preparar: vi.fn(() => new Promise<Result<Blob>>(() => {})) };
    const { result } = renderHook(() =>
      useImagenes({ preparador, cargasGateway: { subirImagen: vi.fn() } }),
    );

    act(() => result.current.agregarArchivos([archivo("a.jpg"), archivo("b.jpg")]));
    act(() => result.current.agregarArchivos([archivo("c.jpg"), archivo("d.jpg")]));

    expect(result.current.imagenes.map((i) => i.archivoOriginal.name)).toEqual(["a.jpg", "b.jpg", "c.jpg"]);
    expect(result.current.avisoLimite).toBe("Puedes adjuntar hasta 3 imágenes por mensaje");
  });

  it("quitar revoca solo su URL, una sola vez, y limpia el aviso", () => {
    const preparador: PreparadorImagen = { preparar: vi.fn(() => new Promise<Result<Blob>>(() => {})) };
    const { result } = renderHook(() =>
      useImagenes({ preparador, cargasGateway: { subirImagen: vi.fn() } }),
    );

    act(() =>
      result.current.agregarArchivos([archivo("a.jpg"), archivo("b.jpg"), archivo("c.jpg"), archivo("d.jpg")]),
    );
    const [primera, segunda] = result.current.imagenes;

    act(() => result.current.quitarImagen(segunda.localId));
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:url-2");
    expect(result.current.avisoLimite).toBeNull();
    expect(result.current.imagenes.map((i) => i.localId)).not.toContain(segunda.localId);
    expect(result.current.imagenes[0].localId).toBe(primera.localId);

    act(() => result.current.quitarImagen("no-existe"));
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(result.current.imagenes).toHaveLength(2);
  });

  it("limpiarTodas revoca cada URL una vez y deja la lista vacía", () => {
    const preparador: PreparadorImagen = { preparar: vi.fn(() => new Promise<Result<Blob>>(() => {})) };
    const { result, unmount } = renderHook(() =>
      useImagenes({ preparador, cargasGateway: { subirImagen: vi.fn() } }),
    );

    act(() =>
      result.current.agregarArchivos([archivo("a.jpg"), archivo("b.jpg"), archivo("c.jpg"), archivo("d.jpg")]),
    );
    act(() => result.current.limpiarTodas());

    expect(result.current.imagenes).toEqual([]);
    expect(result.current.avisoLimite).toBeNull();
    expect(vi.mocked(URL.revokeObjectURL).mock.calls.map((c) => c[0])).toEqual([
      "blob:url-1",
      "blob:url-2",
      "blob:url-3",
    ]);

    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
  });

  it("al desmontar revoca las URL que siguen activas", () => {
    const preparador: PreparadorImagen = { preparar: vi.fn(() => new Promise<Result<Blob>>(() => {})) };
    const { result, unmount } = renderHook(() =>
      useImagenes({ preparador, cargasGateway: { subirImagen: vi.fn() } }),
    );

    act(() => result.current.agregarArchivos([archivo("a.jpg"), archivo("b.jpg")]));
    act(() => result.current.quitarImagen(result.current.imagenes[0].localId));
    unmount();

    expect(vi.mocked(URL.revokeObjectURL).mock.calls.map((c) => c[0])).toEqual(["blob:url-1", "blob:url-2"]);
  });

  it("marcarInvalidaPorCargaId marca solo esa carga, o todas sin id", async () => {
    let n = 0;
    const preparador: PreparadorImagen = { preparar: vi.fn(async () => exito(BLOB)) };
    const cargasGateway: CargasGateway = { subirImagen: vi.fn(async () => exito({ id: `C${++n}` })) };
    const { result } = renderHook(() => useImagenes({ preparador, cargasGateway }));

    act(() => result.current.agregarArchivos([archivo("a.jpg"), archivo("b.jpg")]));
    await waitFor(() => expect(result.current.idsListos).toEqual(["C1", "C2"]));

    act(() => result.current.marcarInvalidaPorCargaId("C2"));
    expect(result.current.imagenes[0]).toMatchObject({ estado: "lista", cargaId: "C1" });
    expect(result.current.imagenes[0].error).toBeUndefined();
    expect(result.current.imagenes[1]).toMatchObject({
      estado: "error",
      error: "Esta imagen ya no es válida; vuelve a adjuntarla",
    });
    expect(result.current.imagenes[1].cargaId).toBeUndefined();
    expect(result.current.idsListos).toEqual(["C1"]);

    act(() => result.current.marcarInvalidaPorCargaId());
    expect(result.current.imagenes.map((i) => i.estado)).toEqual(["error", "error"]);
    expect(result.current.idsListos).toEqual([]);
  });

  it("una carga lista sin id no cuenta como lista", async () => {
    const preparador: PreparadorImagen = { preparar: vi.fn(async () => exito(BLOB)) };
    const cargasGateway: CargasGateway = { subirImagen: vi.fn(async () => exito({ id: "" })) };
    const { result } = renderHook(() => useImagenes({ preparador, cargasGateway }));

    act(() => result.current.agregarArchivos([archivo("a.jpg")]));
    await waitFor(() => expect(result.current.imagenes[0].estado).toBe("lista"));
    expect(result.current.idsListos).toEqual([]);
  });

  it("usa el preparador y el gateway vigentes tras volver a renderizar", async () => {
    const viejo: PreparadorImagen = { preparar: vi.fn(async () => exito(BLOB)) };
    const nuevo: PreparadorImagen = { preparar: vi.fn(async () => exito(BLOB)) };
    const gatewayViejo: CargasGateway = { subirImagen: vi.fn(async () => exito({ id: "V" })) };
    const gatewayNuevo: CargasGateway = { subirImagen: vi.fn(async () => exito({ id: "N" })) };
    const { result, rerender } = renderHook(
      (props: { preparador: PreparadorImagen; cargasGateway: CargasGateway }) => useImagenes(props),
      { initialProps: { preparador: viejo, cargasGateway: gatewayViejo } },
    );

    rerender({ preparador: nuevo, cargasGateway: gatewayNuevo });
    act(() => result.current.agregarArchivos([archivo("a.jpg")]));
    await waitFor(() => expect(result.current.idsListos).toEqual(["N"]));
    expect(viejo.preparar).not.toHaveBeenCalled();
    expect(gatewayViejo.subirImagen).not.toHaveBeenCalled();
  });
});
