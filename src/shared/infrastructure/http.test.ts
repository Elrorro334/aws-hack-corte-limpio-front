// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ejecutarFetchJson } from "./http";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("shared/infrastructure/http", () => {
  it("traduceErroresSinJsonYMensajesPorEstado", async () => {
    const casos: Array<[number, string, string]> = [
      [400, "DESCRIPCION_INVALIDA", "Ocurrió un error al comunicarse con el servidor."],
      [401, "NO_AUTENTICADO", "Inicia sesión para continuar."],
      [404, "COTIZACION_NO_ENCONTRADA", "No existe una cotización con ese identificador."],
      [422, "CONTENIDO_NO_PERMITIDO", "La descripción contiene contenido no permitido."],
      [429, "LIMITE_EXCEDIDO", "Se alcanzó el límite de solicitudes. Intenta más tarde."],
      [503, "COPILOTO_NO_DISPONIBLE", "El copiloto no está disponible en este momento. Intenta de nuevo."],
      [502, "ERROR_INTERNO", "Ocurrió un error al comunicarse con el servidor."],
    ];

    for (const [status, codigo, mensaje] of casos) {
      server.use(
        http.get("http://localhost/recurso", () => new HttpResponse("no-json", { status })),
      );
      const res = await ejecutarFetchJson("http://localhost/recurso", { method: "GET" });
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.codigo).toBe(codigo);
        expect(res.error.mensaje).toBe(mensaje);
        if (status === 429) {
          expect(res.error.reintentarEnSegundos).toBe(5);
        } else {
          expect(res.error.reintentarEnSegundos).toBeUndefined();
        }
      }
    }
  });

  it("jsonConMensajeVacioOSolicitudId_y_RetryAfterInvalido", async () => {
    server.use(
      http.get("http://localhost/recurso", () =>
        HttpResponse.json(
          { codigo: "DESCONOCIDO", mensaje: "   ", solicitudId: 123 },
          { status: 422, headers: { "Retry-After": "0" } },
        ),
      ),
    );
    const res422 = await ejecutarFetchJson("http://localhost/recurso", { method: "GET" });
    expect(res422).toEqual({
      ok: false,
      error: {
        codigo: "CONTENIDO_NO_PERMITIDO",
        mensaje: "La descripción contiene contenido no permitido.",
        solicitudId: undefined,
        reintentarEnSegundos: undefined,
      },
    });

    server.use(
      http.get("http://localhost/recurso", () =>
        HttpResponse.json(
          { codigo: "ERROR_INTERNO", mensaje: "Falla", solicitudId: "req-9" },
          { status: 429, headers: { "Retry-After": "abc" } },
        ),
      ),
    );
    const res429 = await ejecutarFetchJson("http://localhost/recurso", { method: "GET" });
    expect(res429).toEqual({
      ok: false,
      error: {
        codigo: "ERROR_INTERNO",
        mensaje: "Falla",
        solicitudId: "req-9",
        reintentarEnSegundos: 5,
      },
    });

    server.use(
      http.get("http://localhost/recurso", () =>
        HttpResponse.json(
          { codigo: "LIMITE_EXCEDIDO", mensaje: "Espera" },
          { status: 429, headers: { "Retry-After": "-2" } },
        ),
      ),
    );
    const resNeg = await ejecutarFetchJson("http://localhost/recurso", { method: "GET" });
    if (!resNeg.ok) {
      expect(resNeg.error.reintentarEnSegundos).toBe(5);
    }

    const codigos = [
      "DESCRIPCION_INVALIDA",
      "PARTIDAS_INVALIDAS",
      "COTIZACION_NO_ENCONTRADA",
      "COTIZACION_NO_EDITABLE",
      "COPILOTO_NO_DISPONIBLE",
      "CONTENIDO_NO_PERMITIDO",
      "NO_AUTENTICADO",
      "LIMITE_EXCEDIDO",
      "IDEMPOTENCIA_EN_CONFLICTO",
      "ERROR_INTERNO",
    ] as const;

    for (const codigo of codigos) {
      server.use(
        http.get("http://localhost/recurso", () =>
          HttpResponse.json({ codigo, mensaje: "Detalle" }, { status: 400 }),
        ),
      );
      const r = await ejecutarFetchJson("http://localhost/recurso", { method: "GET" });
      expect(r).toEqual({
        ok: false,
        error: {
          codigo,
          mensaje: "Detalle",
          solicitudId: undefined,
          reintentarEnSegundos: undefined,
        },
      });
    }

    const clearSpy = vi.spyOn(globalThis, "clearTimeout");
    server.use(http.get("http://localhost/recurso", () => HttpResponse.json({ ok: 1 })));
    await ejecutarFetchJson("http://localhost/recurso", { method: "GET" });
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });

  it("cancelacionConSignalExternaDevuelveSolicitudCancelada", async () => {
    // Señal abortada previamente
    const preAbort = new AbortController();
    preAbort.abort();
    const resPre = await ejecutarFetchJson("http://localhost/recurso", {
      method: "GET",
      signal: preAbort.signal,
    });
    expect(resPre).toEqual({
      ok: false,
      error: {
        codigo: "SOLICITUD_CANCELADA",
        mensaje: "Solicitud cancelada.",
      },
    });

    // Señal abortada mientras la petición está en curso
    const enCurso = new AbortController();
    server.use(
      http.get("http://localhost/recurso-lento", async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        return HttpResponse.json({ ok: 1 });
      }),
    );

    const promesa = ejecutarFetchJson("http://localhost/recurso-lento", {
      method: "GET",
      signal: enCurso.signal,
    });
    enCurso.abort();
    const resEnCurso = await promesa;
    expect(resEnCurso).toEqual({
      ok: false,
      error: {
        codigo: "SOLICITUD_CANCELADA",
        mensaje: "Solicitud cancelada.",
      },
    });
  });
});
