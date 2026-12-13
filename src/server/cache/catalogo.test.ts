// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  TTL_CATALOGO_MS,
  limpiarCacheCatalogo,
  obtenerCatalogoCacheado,
} from "./catalogo";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  limpiarCacheCatalogo();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

describe("server/cache/catalogo", () => {
  it("obtenerCatalogoCacheado_Reutiliza5MinutosYExpiraDespues", async () => {
    expect(TTL_CATALOGO_MS).toBe(300_000);
    vi.stubEnv("API_BASE_URL", "http://localhost:5078");
    let llamadas = 0;
    let metodoUsado = "";

    server.use(
      http.get("http://localhost:5078/v1/catalogo", ({ request }) => {
        metodoUsado = request.method;
        llamadas += 1;
        return HttpResponse.json({ materiales: [] }, { status: 200 });
      }),
    );

    const sesion = { accessToken: "t", expiresAt: Date.now() + 60_000, modo: "local" as const };
    const t0 = 1_000_000;

    const r1 = await obtenerCatalogoCacheado(sesion, t0);
    const r2 = await obtenerCatalogoCacheado(sesion, t0 + TTL_CATALOGO_MS - 1);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(llamadas).toBe(1);
    expect(metodoUsado).toBe("GET");

    const rExacto = await obtenerCatalogoCacheado(sesion, t0 + TTL_CATALOGO_MS);
    expect(rExacto.status).toBe(200);
    expect(llamadas).toBe(2);
  });

  it("obtenerCatalogoCacheado_NoCacheaErroresNiRespuestasSinMateriales", async () => {
    vi.stubEnv("API_BASE_URL", "http://localhost:5078");
    let llamadas = 0;

    server.use(
      http.get("http://localhost:5078/v1/catalogo", () => {
        llamadas += 1;
        return HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Falla" }, { status: 500 });
      }),
    );

    const sesion = { accessToken: "t", expiresAt: Date.now() + 60_000, modo: "local" as const };
    await obtenerCatalogoCacheado(sesion, 1000);
    await obtenerCatalogoCacheado(sesion, 2000);
    expect(llamadas).toBe(2);

    server.use(
      http.get("http://localhost:5078/v1/catalogo", () => {
        llamadas += 1;
        return HttpResponse.json({ otro: [] }, { status: 200 });
      }),
    );
    await obtenerCatalogoCacheado(sesion, 3000);
    await obtenerCatalogoCacheado(sesion, 4000);
    expect(llamadas).toBe(4);
  });
});
