// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as catalogoGet } from "@/app/api/catalogo/route";
import { cifrarValor } from "@/server/auth/cookies";
import { limpiarCacheCatalogo } from "@/server/cache/catalogo";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { GET as obtenerCotizacionGet } from "./[id]/route";
import { PUT as actualizarPartidasPut } from "./[id]/partidas/route";
import { POST as generarBorradorPost } from "./borradores/route";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  limpiarCacheCatalogo();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

const SECRETO = "12345678901234567890123456789012";

function stubProduccionConSesion(): string {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");

  return cifrarValor(
    { accessToken: "jwt-123", expiresAt: Date.now() + 60_000, modo: "cognito" },
    SECRETO,
  );
}

describe("BFF routes /api/catalogo y /api/cotizaciones/*", () => {
  it("catalogo_SinSesion401_ConSesionCachea5Minutos", async () => {
    const cookie = stubProduccionConSesion();

    const sinSesion = await catalogoGet(new NextRequest("https://app.ejemplo.com/api/catalogo"));
    expect(sinSesion.status).toBe(401);

    let hits = 0;
    server.use(
      http.get("https://api.ejemplo.com/v1/catalogo", () => {
        hits += 1;
        return HttpResponse.json({ materiales: [] });
      }),
    );

    const req1 = new NextRequest("https://app.ejemplo.com/api/catalogo", {
      headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
    });
    const req2 = new NextRequest("https://app.ejemplo.com/api/catalogo", {
      headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
    });

    const r1 = await catalogoGet(req1);
    const r2 = await catalogoGet(req2);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r1.headers.get("Cache-Control")).toContain("max-age=300");
    expect(hits).toBe(1);

    limpiarCacheCatalogo();
    server.use(
      http.get("https://api.ejemplo.com/v1/catalogo", () =>
        HttpResponse.json(
          { codigo: "LIMITE_EXCEDIDO", mensaje: "Espera" },
          { status: 429, headers: { "Retry-After": "9" } },
        ),
      ),
    );
    const rErr = await catalogoGet(req1);
    expect(rErr.status).toBe(429);
    expect(rErr.headers.get("Retry-After")).toBe("9");
    expect(rErr.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("borradores_ValidaOrigenJsonYPropagaIdempotencyKeySinCache", async () => {
    const cookie = stubProduccionConSesion();

    const origenAjeno = await generarBorradorPost(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/borradores", {
        method: "POST",
        headers: {
          origin: "https://atacante.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: "{}",
      }),
    );
    expect(origenAjeno.status).toBe(403);

    const sinClave = await generarBorradorPost(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/borradores", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: JSON.stringify({ descripcion: "2 ventanas" }),
      }),
    );
    expect(sinClave.status).toBe(400);
    expect(await sinClave.json()).toMatchObject({ codigo: "DESCRIPCION_INVALIDA" });

    const jsonMalo = await generarBorradorPost(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/borradores", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
          "Idempotency-Key": "idem-1",
        },
        body: "{no-json",
      }),
    );
    expect(jsonMalo.status).toBe(400);

    const cuerpoGrande = await generarBorradorPost(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/borradores", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
          "Idempotency-Key": "idem-1",
        },
        body: JSON.stringify({ descripcion: "x".repeat(17_000) }),
      }),
    );
    expect(cuerpoGrande.status).toBe(400);

    let keyRecibida: string | null = null;
    vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com/v1/");
    server.use(
      http.post("https://api.ejemplo.com/v1/v1/cotizaciones/borradores", ({ request }) => {
        keyRecibida = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ id: "01ABC" }, { status: 201 });
      }),
    );

    const ok = await generarBorradorPost(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/borradores", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
          "Idempotency-Key": "idem-1",
        },
        body: JSON.stringify({ descripcion: "2 ventanas" }),
      }),
    );

    expect(ok.status).toBe(201);
    expect(keyRecibida).toBe("idem-1");
    expect(ok.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("obtenerYActualizarCotizacion_Maneja401_400_y_NoStore", async () => {
    const cookie = stubProduccionConSesion();

    const sinSesion = await obtenerCotizacionGet(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/01ABC"),
      { params: Promise.resolve({ id: "01ABC" }) },
    );
    expect(sinSesion.status).toBe(401);

    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones/01ABC", () =>
        HttpResponse.json({ id: "01ABC" }, { status: 200 }),
      ),
    );
    const getOk = await obtenerCotizacionGet(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/01ABC", {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
      { params: Promise.resolve({ id: "01ABC" }) },
    );
    expect(getOk.status).toBe(200);
    expect(getOk.headers.get("Cache-Control")).toBe("private, no-store");

    const putAjeno = await actualizarPartidasPut(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/01ABC/partidas", {
        method: "PUT",
        headers: { origin: "https://atacante.com", cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
        body: "{}",
      }),
      { params: Promise.resolve({ id: "01ABC" }) },
    );
    expect(putAjeno.status).toBe(403);

    const putMalo = await actualizarPartidasPut(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/01ABC/partidas", {
        method: "PUT",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: "{malo",
      }),
      { params: Promise.resolve({ id: "01ABC" }) },
    );
    expect(putMalo.status).toBe(400);

    server.use(
      http.put("https://api.ejemplo.com/v1/cotizaciones/01ABC/partidas", () =>
        HttpResponse.json({ id: "01ABC" }, { status: 200 }),
      ),
    );
    const putOk = await actualizarPartidasPut(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/01ABC/partidas", {
        method: "PUT",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: JSON.stringify({ partidas: [] }),
      }),
      { params: Promise.resolve({ id: "01ABC" }) },
    );
    expect(putOk.status).toBe(200);
    expect(putOk.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
