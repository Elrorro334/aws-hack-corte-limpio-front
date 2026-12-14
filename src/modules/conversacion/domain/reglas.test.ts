import { describe, expect, it } from "vitest";
import {
  dimensionesObjetivo,
  esFormatoImagenPermitido,
  fasesProgreso,
  firmaImagen,
  insertarTextoEnCursor,
  mensajeErrorDictado,
  textoChips,
} from "./reglas";

describe("conversacion/domain/reglas (Spec 008 T-002)", () => {
  it("dimensionesObjetivo_ReduceSinAmpliar", () => {
    expect(dimensionesObjetivo(4032, 3024)).toEqual({ ancho: 1568, alto: 1176 });
    expect(dimensionesObjetivo(3024, 4032)).toEqual({ ancho: 1176, alto: 1568 });
    expect(dimensionesObjetivo(800, 600)).toEqual({ ancho: 800, alto: 600 });
    expect(dimensionesObjetivo(1568, 1000)).toEqual({ ancho: 1568, alto: 1000 });
    expect(dimensionesObjetivo(1568, 1568)).toEqual({ ancho: 1568, alto: 1568 });
    expect(dimensionesObjetivo(0, 100)).toEqual({ ancho: 0, alto: 0 });
    expect(dimensionesObjetivo(100, 0)).toEqual({ ancho: 0, alto: 0 });
    expect(dimensionesObjetivo(100, -5)).toEqual({ ancho: 0, alto: 0 });
  });

  it("firmaImagen_DetectaJpegPngWebpYRechazaTexto", () => {
    expect(esFormatoImagenPermitido("image/jpeg")).toBe(true);
    expect(esFormatoImagenPermitido("image/png")).toBe(true);
    expect(esFormatoImagenPermitido("image/webp")).toBe(true);
    expect(esFormatoImagenPermitido("image/gif")).toBe(false);

    const jpegMin = new Uint8Array([0xff, 0xd8, 0xff]);
    expect(firmaImagen(jpegMin)).toBe("image/jpeg");
    expect(firmaImagen(new Uint8Array([0xff, 0xd8]))).toBeNull();
    for (let i = 0; i < 3; i += 1) {
      const roto = new Uint8Array(jpegMin);
      roto[i] ^= 0x01;
      expect(firmaImagen(roto)).toBeNull();
    }

    const pngMin = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(firmaImagen(pngMin)).toBe("image/png");
    expect(firmaImagen(pngMin.slice(0, 7))).toBeNull();
    for (let i = 0; i < 8; i += 1) {
      const roto = new Uint8Array(pngMin);
      roto[i] ^= 0x01;
      expect(firmaImagen(roto)).toBeNull();
    }

    const webpMin = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(firmaImagen(webpMin)).toBe("image/webp");
    expect(firmaImagen(webpMin.slice(0, 11))).toBeNull();
    for (const idx of [0, 1, 2, 3, 8, 9, 10, 11]) {
      const roto = new Uint8Array(webpMin);
      roto[idx] ^= 0x01;
      expect(firmaImagen(roto)).toBeNull();
    }

    expect(firmaImagen(new TextEncoder().encode("Hola soy un archivo de texto"))).toBeNull();
  });

  it("textoChips_mensajeErrorDictado_fasesProgreso_e_insertarTextoEnCursor", () => {
    expect(
      textoChips(
        { agregadas: ["p1", "p3", "p99"], actualizadas: ["p1", "p88"], eliminadas: ["p2"] },
        ["p1", "p4", "p3"],
      ),
    ).toEqual([
      "Agregó la partida 1",
      "Agregó la partida 3",
      "Agregó una partida",
      "Cambió la partida 1",
      "Cambió una partida",
      "Quitó una partida",
    ]);

    expect(mensajeErrorDictado("not-allowed")).toBe("Permite el uso del micrófono para dictar");
    expect(mensajeErrorDictado("service-not-allowed")).toBe(
      "Permite el uso del micrófono para dictar",
    );
    expect(mensajeErrorDictado("no-speech")).toBe("No escuchamos nada. Intenta de nuevo");
    expect(mensajeErrorDictado("network")).toBe("El dictado necesita conexión a internet");
    expect(mensajeErrorDictado("audio-capture")).toBe("No encontramos un micrófono");
    expect(mensajeErrorDictado("aborted")).toBe("No se pudo dictar. Escribe tu mensaje");

    expect(fasesProgreso(0, true)).toBe("Leyendo tu mensaje…");
    expect(fasesProgreso(2, true)).toBe("Leyendo tu mensaje…");
    expect(fasesProgreso(3, true)).toBe("Revisando las imágenes…");
    expect(fasesProgreso(3, false)).toBe("Leyendo tu mensaje…");
    expect(fasesProgreso(8, false)).toBe("Actualizando partidas…");
    expect(fasesProgreso(10, true)).toBe("Actualizando partidas…");

    expect(insertarTextoEnCursor("Ventana", "de 1.50", 7, 7)).toEqual({
      texto: "Ventana de 1.50",
      nuevaPosicion: 15,
    });
    expect(insertarTextoEnCursor("Una ventana", "nueva", 11, 11)).toEqual({
      texto: "Una ventana nueva",
      nuevaPosicion: 17,
    });
    expect(insertarTextoEnCursor("Ventana grande", "corrediza", 8, 8)).toEqual({
      texto: "Ventana corrediza grande",
      nuevaPosicion: 18,
    });
    expect(insertarTextoEnCursor("Hola mundo grande", "bonito", 4, 4)).toEqual({
      texto: "Hola bonito mundo grande",
      nuevaPosicion: 11,
    });
    expect(insertarTextoEnCursor("Texto", "   ", 5, 5)).toEqual({
      texto: "Texto",
      nuevaPosicion: 5,
    });
  });
});
