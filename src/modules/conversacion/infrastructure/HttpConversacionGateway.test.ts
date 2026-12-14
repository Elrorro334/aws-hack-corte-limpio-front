// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { crearCasosUsoConversacion } from "../application/casosUso";
import { HttpCargasGateway } from "./HttpCargasGateway";
import { HttpConversacionGateway } from "./HttpConversacionGateway";
import { PreparadorImagenCanvas } from "./PreparadorImagenCanvas";

const server = setupServer();
let fetchMsw: typeof fetch;

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
  fetchMsw = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
    return fetchMsw(url, init);
  }) as typeof fetch;
});
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => {
  globalThis.fetch = fetchMsw;
  server.close();
});

const ID = "01JFA1234567890ABCDEFGHJKM";
const UUID = "123e4567-e89b-42d3-a456-426614174000";

describe("conversacion/infrastructure gateways y preparador (Spec 008 T-006)", () => {
  it("espera la firma y la subida de la imagen antes de agotar el plazo", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((_url, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Abortado", "AbortError")));
      }),
    );

    try {
      const subida = new HttpCargasGateway().subirImagen(new Blob(["imagen"]));
      const senal = fetchMock.mock.calls[0]?.[1]?.signal;
      await vi.advanceTimersByTimeAsync(39_999);
      expect(senal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(senal?.aborted).toBe(true);
      expect(await subida).toMatchObject({ ok: false, error: { codigo: "TIEMPO_AGOTADO" } });
    } finally {
      fetchMock.mockRestore();
      vi.useRealTimers();
    }
  });

  it("HttpCargasGateway_y_HttpConversacionGateway_InteractuanConBff", async () => {
    const casos = crearCasosUsoConversacion(
      new HttpCargasGateway(),
      new HttpConversacionGateway<{ id: string }>(),
    );

    let keyRecibida: string | null = null;
    let contentTypeRecibido: string | null = null;
    let archivoSubidoNombre: string | null = null;
    const cuerposPost: unknown[] = [];

    server.use(
      http.post("http://localhost/api/cargas/imagenes", async ({ request }) => {
        const fd = await request.formData();
        const file = fd.get("archivo");
        archivoSubidoNombre = file instanceof File ? file.name : null;
        return HttpResponse.json({ id: ID }, { status: 201 });
      }),
      http.get(`http://localhost/api/cotizaciones/${ID}/mensajes`, ({ request }) => {
        expect(request.method).toBe("GET");
        return HttpResponse.json({ turnos: [], maximoTurnos: 30 });
      }),
      http.post(`http://localhost/api/cotizaciones/${ID}/mensajes`, async ({ request }) => {
        keyRecibida = request.headers.get("Idempotency-Key");
        contentTypeRecibido = request.headers.get("Content-Type");
        cuerposPost.push(await request.json());
        return HttpResponse.json({
          cotizacion: { id: ID },
          mensaje: {
            turno: 2,
            texto: "Agrega cancel",
            imagenes: 1,
            respuesta: "Agregado.",
            cambios: { agregadas: ["p2"], actualizadas: [], eliminadas: [] },
            creadoEn: "2026-12-13T18:00:00Z",
          },
        });
      }),
    );

    const subida = await casos.subirImagen(new Blob([new Uint8Array([0xff, 0xd8, 0xff])]));
    expect(subida).toEqual({ ok: true, valor: { id: ID } });
    expect(archivoSubidoNombre).toBe("imagen.jpg");

    const lista = await casos.listarMensajes(ID);
    expect(lista).toEqual({ ok: true, valor: { turnos: [], maximoTurnos: 30 } });

    // Validaciones locales de casosUso con código y mensaje exactos
    expect(await casos.enviarMensaje(ID, { texto: "   ", idempotencyKey: UUID })).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Escribe un mensaje o adjunta al menos una imagen.",
      },
    });
    expect(await casos.enviarMensaje(ID, { idempotencyKey: UUID })).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Escribe un mensaje o adjunta al menos una imagen.",
      },
    });
    expect(
      await casos.enviarMensaje(ID, { texto: "x".repeat(2001), idempotencyKey: UUID }),
    ).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El mensaje no puede superar 2000 caracteres.",
      },
    });
    expect(
      await casos.enviarMensaje(ID, { imagenes: [ID, ID, ID, ID], idempotencyKey: UUID }),
    ).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "Puedes adjuntar hasta 3 imágenes por mensaje.",
      },
    });

    // Solo texto (exactamente 2000 chars) omite clave `imagenes`
    const soloTexto = await casos.enviarMensaje(ID, {
      texto: `  ${"a".repeat(2000)}  `,
      idempotencyKey: UUID,
    });
    expect(soloTexto.ok).toBe(true);
    expect(cuerposPost[0]).toEqual({ texto: "a".repeat(2000) });

    // Solo imágenes (exactamente 3) omite clave `texto`
    const soloImgs = await casos.enviarMensaje(ID, {
      imagenes: [ID, ID, ID],
      idempotencyKey: UUID,
    });
    expect(soloImgs.ok).toBe(true);
    expect(cuerposPost[1]).toEqual({ imagenes: [ID, ID, ID] });

    // Ambos texto e imágenes
    const enviado = await casos.enviarMensaje(ID, {
      texto: "Agrega cancel",
      imagenes: [ID],
      idempotencyKey: UUID,
    });
    expect(enviado.ok).toBe(true);
    expect(keyRecibida).toBe(UUID);
    expect(contentTypeRecibido).toBe("application/json");
    expect(cuerposPost[2]).toEqual({ texto: "Agrega cancel", imagenes: [ID] });
  });

  it("PreparadorImagenCanvas_UsaOffscreenCanvasYCierraBitmap", async () => {
    const closeSpy = vi.fn();
    const fillRect = vi.fn();
    const drawImage = vi.fn();
    const ctxTipos: string[] = [];
    const convertToBlob = vi
      .fn()
      .mockResolvedValueOnce(new Blob([new Uint8Array(1_572_865)], { type: "image/jpeg" }))
      .mockResolvedValueOnce(new Blob([], { type: "image/jpeg" }))
      .mockResolvedValueOnce(new Blob([new Uint8Array(1_572_864)], { type: "image/jpeg" }));

    const origCreate = globalThis.createImageBitmap;
    const origOffscreen = globalThis.OffscreenCanvas;

    const createBitmapSpy = vi.fn(async () => ({
      width: 4032,
      height: 3024,
      close: closeSpy,
    }));
    globalThis.createImageBitmap = createBitmapSpy as unknown as typeof createImageBitmap;

    globalThis.OffscreenCanvas = class {
      width: number;
      height: number;
      constructor(w: number, h: number) {
        this.width = w;
        this.height = h;
      }
      getContext(tipo: string) {
        ctxTipos.push(tipo);
        return { fillStyle: "", fillRect, drawImage };
      }
      convertToBlob = convertToBlob;
    } as unknown as typeof OffscreenCanvas;

    try {
      const preparador = new PreparadorImagenCanvas();
      const res = await preparador.preparar(
        new File([new Uint8Array([0xff, 0xd8, 0xff])], "foto.jpg", { type: "image/jpeg" }),
      );
      expect(res.ok).toBe(true);
      expect(createBitmapSpy).toHaveBeenCalledWith(expect.any(File), {
        imageOrientation: "from-image",
      });
      expect(ctxTipos).toEqual(["2d", "2d", "2d"]);
      expect(closeSpy).toHaveBeenCalledTimes(1);
      expect(fillRect).toHaveBeenCalledWith(0, 0, 1568, 1176);
      expect(convertToBlob).toHaveBeenNthCalledWith(1, { type: "image/jpeg", quality: 0.85 });
      expect(convertToBlob).toHaveBeenNthCalledWith(2, { type: "image/jpeg", quality: 0.7 });
      expect(convertToBlob).toHaveBeenNthCalledWith(3, { type: "image/jpeg", quality: 0.55 });

      // Alto 0 -> IMAGEN_INVALIDA exacto
      globalThis.createImageBitmap = vi.fn(async () => ({
        width: 100,
        height: 0,
        close: vi.fn(),
      })) as unknown as typeof createImageBitmap;
      expect(
        await preparador.preparar(
          new File([new Uint8Array([0xff, 0xd8, 0xff])], "cero.jpg", { type: "image/jpeg" }),
        ),
      ).toEqual({
        ok: false,
        error: {
          codigo: "IMAGEN_INVALIDA",
          mensaje: "No pudimos usar esta imagen. Prueba con otra foto o una captura de pantalla",
        },
      });

      // Si falla createImageBitmap (ej. HEIC no soportado) devuelve error exacto
      globalThis.createImageBitmap = vi.fn(async () => {
        throw new Error("Unsupported");
      }) as unknown as typeof createImageBitmap;
      expect(
        await preparador.preparar(new File(["heic"], "foto.heic", { type: "image/heic" })),
      ).toEqual({
        ok: false,
        error: {
          codigo: "IMAGEN_INVALIDA",
          mensaje: "No pudimos usar esta imagen. Prueba con otra foto o una captura de pantalla",
        },
      });
    } finally {
      globalThis.createImageBitmap = origCreate;
      globalThis.OffscreenCanvas = origOffscreen;
    }
  });
});
