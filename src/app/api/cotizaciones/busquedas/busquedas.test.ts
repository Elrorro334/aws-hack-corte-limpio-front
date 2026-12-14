// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { POST } from "./route";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

const SECRETO = "12345678901234567890123456789012";

function stubProduccionConSesion(refreshToken?: string): string {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");

  return cifrarValor(
    {
      accessToken: "jwt-123",
      ...(refreshToken ? { refreshToken } : {}),
      expiresAt: Date.now() + 60_000,
      modo: "cognito",
    },
    SECRETO,
  );
}

describe("BFF POST /api/cotizaciones/busquedas (T-004)", () => {
  it("CA_005_10_OriginAjenoOAusenteResponde403SinLlamarAlBack", async () => {
    const cookie = stubProduccionConSesion();

    const ajeno = await POST(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/busquedas", {
        method: "POST",
        headers: {
          origin: "https://atacante.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: JSON.stringify({ q: "martinez" }),
      }),
    );
    expect(ajeno.status).toBe(403);
    expect(ajeno.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await ajeno.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "Origen de solicitud no permitido.",
    });

    const ausente = await POST(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/busquedas", {
        method: "POST",
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
        body: JSON.stringify({ q: "martinez" }),
      }),
    );
    expect(ausente.status).toBe(403);
    expect(ausente.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("sinSesionResponde401ConNoStoreSinLlamarAlBack", async () => {
    stubProduccionConSesion();

    const res = await POST(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/busquedas", {
        method: "POST",
        headers: { origin: "https://app.ejemplo.com" },
        body: JSON.stringify({ q: "martinez" }),
      }),
    );

    expect(res.status).toBe(401);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it.each([
    JSON.stringify({ extra: true }),
    JSON.stringify({ q: "a" }),
    JSON.stringify({ q: "   " }),
    JSON.stringify({ q: "a".repeat(81) }),
    JSON.stringify({ q: "texto\nmalo" }),
    JSON.stringify({ estado: "borrador" }),
    JSON.stringify({ limite: 0 }),
    JSON.stringify({ limite: 51 }),
    JSON.stringify({ cursor: "malo/caracter" }),
    JSON.stringify({ cursor: "a".repeat(161) }),
    JSON.stringify({ desde: "2026-02-30" }),
    JSON.stringify({ hasta: "2099-01-01" }),
    JSON.stringify({ desde: "2026-12-10", hasta: "2026-12-01" }),
    JSON.stringify({ desde: "2025-01-01", hasta: "2026-12-01" }),
    "{json-roto",
  ])("CA_005_10_CuerpoInvalido %s Responde400SinLlamarAlBack", async (cuerpo) => {
    const cookie = stubProduccionConSesion();

    const res = await POST(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/busquedas", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: cuerpo,
      }),
    );

    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toMatchObject({ codigo: "PARAMETROS_INVALIDOS" });
  });

  it("CA_005_10_CuerpoMayorA2KbResponde400YExacto2KbPasaSinRegistrarTexto", async () => {
    const cookie = stubProduccionConSesion();
    const base = '{"q":"martinez","estado":"por_completar"}';
    const grande = base + " ".repeat(2049 - Buffer.byteLength(base, "utf8"));

    const resGrande = await POST(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/busquedas", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: grande,
      }),
    );
    expect(resGrande.status).toBe(400);
    expect(resGrande.headers.get("Cache-Control")).toBe("private, no-store");

    let cuerpoRecibido: unknown = null;
    let authRecibido: string | null = null;
    server.use(
      http.post("https://api.ejemplo.com/v1/cotizaciones/busquedas", async ({ request }) => {
        cuerpoRecibido = await request.json();
        authRecibido = request.headers.get("Authorization");
        return HttpResponse.json({
          cotizaciones: [],
          siguienteCursor: "cur-1",
          revisionCompleta: false,
        });
      }),
    );

    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const exacto = base + " ".repeat(2048 - Buffer.byteLength(base, "utf8"));
      const resOk = await POST(
        new NextRequest("https://app.ejemplo.com/api/cotizaciones/busquedas", {
          method: "POST",
          headers: {
            origin: "https://app.ejemplo.com",
            cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
          },
          body: exacto,
        }),
      );
      expect(resOk.status).toBe(200);
      expect(resOk.headers.get("Cache-Control")).toBe("private, no-store");
      expect(authRecibido).toBe("Bearer jwt-123");
      expect(cuerpoRecibido).toEqual({ q: "martinez", estado: "por_completar" });
      expect(await resOk.json()).toEqual({
        cotizaciones: [],
        siguienteCursor: "cur-1",
        revisionCompleta: false,
      });

      const todosLosLogs = [
        ...logSpy.mock.calls,
        ...infoSpy.mock.calls,
        ...warnSpy.mock.calls,
        ...errorSpy.mock.calls,
      ]
        .flat()
        .map(String)
        .join(" ");
      expect(todosLosLogs).not.toContain("martinez");
    } finally {
      logSpy.mockRestore();
      infoSpy.mockRestore();
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });
});
