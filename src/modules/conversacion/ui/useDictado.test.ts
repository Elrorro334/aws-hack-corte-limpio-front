import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CallbacksReconocedorVoz, ReconocedorVoz } from "../application/puertos";
import { CLAVE_AVISO_DICTADO } from "../domain/reglas";
import { useDictado } from "./useDictado";

function crearReconocedor(disponible = true) {
  let callbacks: CallbacksReconocedorVoz | null = null;
  const reconocedor: ReconocedorVoz = {
    disponible,
    iniciar: vi.fn((cbs: CallbacksReconocedorVoz) => {
      callbacks = cbs;
    }),
    detener: vi.fn(),
  };
  return {
    reconocedor,
    resultado: (texto: string, esFinal: boolean) => callbacks?.onResultado({ texto, esFinal }),
    error: (codigo: string) => callbacks?.onError(codigo),
    fin: () => callbacks?.onFin(),
  };
}

describe("useDictado (FR-008-16 a 19)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("empieza sin escuchar, sin aviso, sin error y sin texto provisional", () => {
    const voz = crearReconocedor(false);
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    expect(result.current.disponible).toBe(false);
    expect(result.current.escuchando).toBe(false);
    expect(result.current.mostrarAvisoPrivacidad).toBe(false);
    expect(result.current.errorDictado).toBeNull();
    expect(result.current.textoProvisional).toBe("");
  });

  it("la primera vez pide el aviso; cancelar no guarda nada ni escucha", () => {
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    expect(result.current.mostrarAvisoPrivacidad).toBe(true);
    expect(voz.reconocedor.iniciar).not.toHaveBeenCalled();

    act(() => result.current.cancelarAvisoPrivacidad());
    expect(result.current.mostrarAvisoPrivacidad).toBe(false);
    expect(result.current.escuchando).toBe(false);
    expect(window.localStorage.getItem(CLAVE_AVISO_DICTADO)).toBeNull();
  });

  it("confirmar guarda la bandera, cierra el aviso y empieza a escuchar", () => {
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    act(() => result.current.confirmarAvisoPrivacidad());

    expect(window.localStorage.getItem(CLAVE_AVISO_DICTADO)).toBe("1");
    expect(result.current.mostrarAvisoPrivacidad).toBe(false);
    expect(result.current.escuchando).toBe(true);
    expect(voz.reconocedor.iniciar).toHaveBeenCalledTimes(1);
  });

  it("con la bandera ya guardada escucha directo; una bandera distinta de 1 vuelve a pedir el aviso", () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    expect(result.current.mostrarAvisoPrivacidad).toBe(false);
    expect(result.current.escuchando).toBe(true);

    cleanup();
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "0");
    const otra = crearReconocedor();
    const segundo = renderHook(() => useDictado({ reconocedor: otra.reconocedor, onTextoFinal: vi.fn() }));
    act(() => segundo.result.current.alternarDictado());
    expect(segundo.result.current.mostrarAvisoPrivacidad).toBe(true);
    expect(otra.reconocedor.iniciar).not.toHaveBeenCalled();
  });

  it("sin localStorage disponible pide el aviso y confirmar sigue funcionando", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("privado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("privado");
    });
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    expect(result.current.mostrarAvisoPrivacidad).toBe(true);
    act(() => result.current.confirmarAvisoPrivacidad());
    expect(result.current.escuchando).toBe(true);
  });

  it("muestra el texto provisional y entrega solo el final al callback vigente", () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const primero = vi.fn();
    const segundo = vi.fn();
    const { result, rerender } = renderHook(
      (props: { onTextoFinal: (t: string) => void }) =>
        useDictado({ reconocedor: voz.reconocedor, onTextoFinal: props.onTextoFinal }),
      { initialProps: { onTextoFinal: primero } },
    );

    act(() => result.current.alternarDictado());
    expect(result.current.textoProvisional).toBe("");
    act(() => voz.resultado("dos vent", false));
    expect(result.current.textoProvisional).toBe("dos vent");

    rerender({ onTextoFinal: segundo });
    act(() => voz.resultado("dos ventanas", true));
    expect(result.current.textoProvisional).toBe("");
    expect(segundo).toHaveBeenCalledWith("dos ventanas");
    expect(primero).not.toHaveBeenCalled();
  });

  it("un error detiene, borra el provisional y muestra el mensaje; volver a dictar lo limpia", () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    act(() => voz.resultado("hola", false));
    act(() => voz.error("no-speech"));
    expect(result.current.escuchando).toBe(false);
    expect(result.current.textoProvisional).toBe("");
    expect(result.current.errorDictado).toBe("No escuchamos nada. Intenta de nuevo");

    act(() => result.current.alternarDictado());
    expect(result.current.errorDictado).toBeNull();
    expect(result.current.escuchando).toBe(true);
  });

  it("al terminar el reconocedor deja de escuchar y borra el provisional", () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    act(() => voz.resultado("hola", false));
    act(() => voz.fin());
    expect(result.current.escuchando).toBe(false);
    expect(result.current.textoProvisional).toBe("");
  });

  it("alternar mientras escucha detiene y borra el provisional", () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    act(() => voz.resultado("hola", false));
    act(() => result.current.alternarDictado());
    expect(voz.reconocedor.detener).toHaveBeenCalledTimes(1);
    expect(result.current.escuchando).toBe(false);
    expect(result.current.textoProvisional).toBe("");
    expect(voz.reconocedor.iniciar).toHaveBeenCalledTimes(1);
  });

  it("corta el dictado a los 60 s", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    act(() => voz.resultado("hola", false));
    act(() => vi.advanceTimersByTime(59_999));
    expect(result.current.escuchando).toBe(true);
    expect(voz.reconocedor.detener).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(voz.reconocedor.detener).toHaveBeenCalledTimes(1);
    expect(result.current.escuchando).toBe(false);
    expect(result.current.textoProvisional).toBe("");
  });

  it("detener, terminar o fallar cancela el corte de 60 s", () => {
    vi.useFakeTimers();
    const limpiar = vi.spyOn(globalThis, "clearTimeout");
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const { result } = renderHook(() => useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }));

    act(() => result.current.alternarDictado());
    act(() => voz.fin());
    act(() => vi.advanceTimersByTime(60_000));
    expect(voz.reconocedor.detener).not.toHaveBeenCalled();

    act(() => result.current.alternarDictado());
    act(() => voz.error("network"));
    act(() => vi.advanceTimersByTime(60_000));
    expect(voz.reconocedor.detener).not.toHaveBeenCalled();

    act(() => result.current.alternarDictado());
    act(() => result.current.alternarDictado());
    expect(voz.reconocedor.detener).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(60_000));
    expect(voz.reconocedor.detener).toHaveBeenCalledTimes(1);
    expect(limpiar).toHaveBeenCalled();
  });

  it("al desmontar detiene el reconocedor y cancela el corte", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const voz = crearReconocedor();
    const { result, unmount } = renderHook(() =>
      useDictado({ reconocedor: voz.reconocedor, onTextoFinal: vi.fn() }),
    );

    act(() => result.current.alternarDictado());
    unmount();
    expect(voz.reconocedor.detener).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(60_000));
    expect(voz.reconocedor.detener).toHaveBeenCalledTimes(1);
  });

  it("al cambiar de reconocedor detiene el anterior y usa el nuevo", () => {
    window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    const viejo = crearReconocedor();
    const nuevo = crearReconocedor();
    const { result, rerender } = renderHook(
      (props: { reconocedor: ReconocedorVoz }) => useDictado({ reconocedor: props.reconocedor, onTextoFinal: vi.fn() }),
      { initialProps: { reconocedor: viejo.reconocedor } },
    );

    rerender({ reconocedor: nuevo.reconocedor });
    expect(viejo.reconocedor.detener).toHaveBeenCalledTimes(1);
    act(() => result.current.alternarDictado());
    expect(nuevo.reconocedor.iniciar).toHaveBeenCalledTimes(1);
    expect(viejo.reconocedor.iniciar).not.toHaveBeenCalled();
  });
});
