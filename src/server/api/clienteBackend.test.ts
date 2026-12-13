// @vitest-environment node
import { delay, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { llamarBackend } from "./clienteBackend";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

describe("server/api/clienteBackend (MSW)", () => {
  it("llamarBackend_AdjuntaBearerXRequestIdEIdempotencyKey", async () => {
    vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
    let authHeader: string | null = null;
    let reqId: string | null = null;
    let idemp: string | null = null;

    let acceptHeader: string | null = null;
    let contentTypePost: string | null = null;

    server.use(
      http.post("https://api.ejemplo.com/v1/cotizaciones/borradores", ({ request }) => {
        authHeader = request.headers.get("Authorization");
        reqId = request.headers.get("X-Request-Id");
        idemp = request.headers.get("Idempotency-Key");
        acceptHeader = request.headers.get("Accept");
        contentTypePost = request.headers.get("Content-Type");
        return HttpResponse.json({ id: "01ABC" }, { status: 201 });
      }),
    );

    const res = await llamarBackend<{ id: string }>({
      ruta: "/v1/cotizaciones/borradores",
      metodo: "POST",
      sesion: { accessToken: "jwt-real", expiresAt: Date.now() + 60_000, modo: "cognito" },
      cuerpo: { descripcion: "ventana" },
      idempotencyKey: "k-1",
    });

    expect(res.status).toBe(201);
    expect(res.datos).toEqual({ id: "01ABC" });
    expect(authHeader).toBe("Bearer jwt-real");
    expect(acceptHeader).toBe("application/json");
    expect(contentTypePost).toBe("application/json");
    expect(reqId).toBeTruthy();
    expect(idemp).toBe("k-1");
  });

  it("llamarBackend_EnModoLocalNoEnviaBearerFalsoYPropagaRetryAfter", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:5078");
    let authHeader: string | null = "algo";

    server.use(
      http.get("http://localhost:5078/v1/catalogo", ({ request }) => {
        authHeader = request.headers.get("Authorization");
        return HttpResponse.json(
          { codigo: "LIMITE_EXCEDIDO", mensaje: "Espera" },
          { status: 429, headers: { "Retry-After": "10" } },
        );
      }),
    );

    const res = await llamarBackend({
      ruta: "/v1/catalogo",
      metodo: "GET",
      sesion: { accessToken: "dev-local-token", expiresAt: Date.now() + 60_000, modo: "local" },
    });

    expect(authHeader).toBeNull();
    expect(res.status).toBe(429);
    expect(res.retryAfter).toBe("10");
  });

  it("llamarBackend_ManejaRespuestaNoJsonYTimeout", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:5078");

    server.use(
      http.get("http://localhost:5078/v1/catalogo", () => new HttpResponse("bad", { status: 502 })),
    );
    const noJson = await llamarBackend({
      ruta: "/v1/catalogo",
      metodo: "GET",
      sesion: { accessToken: "t", expiresAt: Date.now() + 60_000, modo: "local" },
    });
    expect(noJson.status).toBe(502);
    expect(noJson.datos).toMatchObject({
      codigo: "ERROR_INTERNO",
      mensaje: "El servidor devolvió una respuesta inesperada.",
    });
    expect((noJson.datos as { solicitudId?: string }).solicitudId).toBeTruthy();

    server.use(
      http.get("http://localhost:5078/v1/catalogo", async () => {
        await delay(150);
        return HttpResponse.json({ materiales: [] });
      }),
    );
    const timeoutRes = await llamarBackend({
      ruta: "/v1/catalogo",
      metodo: "GET",
      sesion: { accessToken: "t", expiresAt: Date.now() + 60_000, modo: "local" },
      timeoutMs: 25,
    });
    expect(timeoutRes.status).toBe(503);
    expect(timeoutRes.datos).toMatchObject({
      codigo: "COPILOTO_NO_DISPONIBLE",
      mensaje: "El servicio tardó demasiado en responder. Intenta de nuevo.",
    });
    expect((timeoutRes.datos as { solicitudId?: string }).solicitudId).toBeTruthy();

    server.use(http.get("http://localhost:5078/v1/catalogo", () => HttpResponse.error()));
    const redRes = await llamarBackend({
      ruta: "/v1/catalogo",
      metodo: "GET",
      sesion: { accessToken: "t", expiresAt: Date.now() + 60_000, modo: "local" },
    });
    expect(redRes.status).toBe(503);
    expect(redRes.datos).toMatchObject({
      codigo: "COPILOTO_NO_DISPONIBLE",
      mensaje: "No fue posible conectar con el servicio de cotizaciones.",
    });
  });
});
