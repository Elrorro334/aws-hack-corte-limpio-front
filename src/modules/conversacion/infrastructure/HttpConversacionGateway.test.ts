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
  it("HttpCargasGateway_y_HttpConversacionGateway_InteractuanConBff", async () => {
    const casos = crearCasosUsoConversacion(
      new HttpCargasGateway(),
      new HttpConversacionGateway<{ id: string }>(),
    );

    let keyRecibida: string | null = null;
    server.use(
      http.post("http://localhost/api/cargas/imagenes", () =>
        HttpResponse.json({ id: ID }, { status: 201 }),
      ),
      http.get(`http://localhost/api/cotizaciones/${ID}/mensajes`, () =>
        HttpResponse.json({ turnos: [], maximoTurnos: 30 }),
      ),
      http.post(`http://localhost/api/cotizaciones/${ID}/mensajes`, ({ request }) => {
        keyRecibida = request.headers.get("Idempotency-Key");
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

    const lista = await casos.listarMensajes(ID);
    expect(lista).toEqual({ ok: true, valor: { turnos: [], maximoTurnos: 30 } });

    // Validaciones locales de casosUso antes de llamar al gateway
    expect((await casos.enviarMensaje(ID, { texto: "   ", idempotencyKey: UUID })).ok).toBe(false);
    expect(
      (await casos.enviarMensaje(ID, { texto: "x".repeat(2001), idempotencyKey: UUID })).ok,
    ).toBe(false);
    expect(
      (
        await casos.enviarMensaje(ID, {
          imagenes: [ID, ID, ID, ID],
          idempotencyKey: UUID,
        })
      ).ok,
    ).toBe(false);

    const enviado = await casos.enviarMensaje(ID, {
      texto: "Agrega cancel",
      imagenes: [ID],
      idempotencyKey: UUID,
    });
    expect(enviado.ok).toBe(true);
    expect(keyRecibida).toBe(UUID);
  });

  it("PreparadorImagenCanvas_UsaOffscreenCanvasYCierraBitmap", async () => {
    const closeSpy = vi.fn();
    const fillRect = vi.fn();
    const drawImage = vi.fn();
    const convertToBlob = vi
      .fn()
      .mockResolvedValueOnce(new Blob([new Uint8Array(2_000_000)], { type: "image/jpeg" }))
      .mockResolvedValueOnce(new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" }));

    const origCreate = globalThis.createImageBitmap;
    const origOffscreen = globalThis.OffscreenCanvas;

    globalThis.createImageBitmap = vi.fn(async () => ({
      width: 4032,
      height: 3024,
      close: closeSpy,
    })) as unknown as typeof createImageBitmap;

    globalThis.OffscreenCanvas = class {
      width: number;
      height: number;
      constructor(w: number, h: number) {
        this.width = w;
        this.height = h;
      }
      getContext() {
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
      expect(closeSpy).toHaveBeenCalledTimes(1);
      expect(fillRect).toHaveBeenCalledWith(0, 0, 1568, 1176);
      expect(convertToBlob).toHaveBeenNthCalledWith(1, { type: "image/jpeg", quality: 0.85 });
      expect(convertToBlob).toHaveBeenNthCalledWith(2, { type: "image/jpeg", quality: 0.7 });

      // Si falla createImageBitmap (ej. HEIC no soportado) devuelve error claro
      globalThis.createImageBitmap = vi.fn(async () => {
        throw new Error("Unsupported");
      }) as unknown as typeof createImageBitmap;
      const err = await preparador.preparar(
        new File(["heic"], "foto.heic", { type: "image/heic" }),
      );
      expect(err.ok).toBe(false);
      if (!err.ok) {
        expect(err.error.mensaje).toContain("No pudimos usar esta imagen");
      }
    } finally {
      globalThis.createImageBitmap = origCreate;
      globalThis.OffscreenCanvas = origOffscreen;
    }
  });
});
