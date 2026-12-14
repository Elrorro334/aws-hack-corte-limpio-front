// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { GET } from "./route";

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

describe("BFF GET /api/cotizaciones", () => {
  it("sinSesion_Responde401ConNoStoreSinLlamarAlBack", async () => {
    stubProduccionConSesion();

    const res = await GET(new NextRequest("https://app.ejemplo.com/api/cotizaciones"));

    expect(res.status).toBe(401);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "Inicia sesión para continuar.",
    });
  });

  it.each([
    "?desconocido=1",
    "?Limite=10",
    "?limite=10&limite=20",
    "?limite=0",
    "?limite=51",
    "?limite=abc",
    "?limite=1.5",
    "?archivadas=si",
    "?archivadas=1",
    "?cursor=",
    "?cursor=mal+caracter",
    "?cursor=mal/caracter",
    `?cursor=${"a".repeat(129)}`,
  ])("CA_004_10_ParametroInvalido %s Responde400SinLlamarAlBack", async (query) => {
    const cookie = stubProduccionConSesion();

    const res = await GET(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones${query}`, {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
    );

    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los parámetros de consulta no son válidos.",
    });
  });

  it("CA_004_11_ReenviaSoloParametrosValidosConBearerYRequestIdYRespondeNoStore", async () => {
    const cookie = stubProduccionConSesion();
    let urlRecibida = "";
    let authRecibido: string | null = null;
    let requestId: string | null = null;

    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", ({ request }) => {
        urlRecibida = request.url;
        authRecibido = request.headers.get("Authorization");
        requestId = request.headers.get("X-Request-Id");
        return HttpResponse.json({
          cotizaciones: [],
          siguienteCursor: "eyJ2IjoxfQ",
        });
      }),
    );

    const res = await GET(
      new NextRequest(
        "https://app.ejemplo.com/api/cotizaciones?limite=20&archivadas=true&cursor=eyJ2IjoxfQ",
        {
          headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
        },
      ),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(urlRecibida).toBe(
      "https://api.ejemplo.com/v1/cotizaciones?limite=20&archivadas=true&cursor=eyJ2IjoxfQ",
    );
    expect(authRecibido).toBe("Bearer jwt-123");
    expect(requestId).toBeTruthy();
    expect(await res.json()).toEqual({ cotizaciones: [], siguienteCursor: "eyJ2IjoxfQ" });

    // Sin parámetros no agrega "?" y permite GET sin validar Origin de mutación; archivadas=false se reenvía
    const urls: string[] = [];
    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", ({ request }) => {
        urls.push(request.url);
        return HttpResponse.json({ cotizaciones: [] });
      }),
    );

    const resSinParams = await GET(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones", {
        headers: {
          origin: "https://otro.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
      }),
    );
    expect(resSinParams.status).toBe(200);

    const resFalse = await GET(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones?archivadas=false", {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
    );
    expect(resFalse.status).toBe(200);
    expect(urls).toEqual([
      "https://api.ejemplo.com/v1/cotizaciones",
      "https://api.ejemplo.com/v1/cotizaciones?archivadas=false",
    ]);
  });

  it("ante401DelBack_RenuevaUnaVezYReintentaConNuevoToken", async () => {
    const cookie = stubProduccionConSesion("refresh-ok");
    const auths: Array<string | null> = [];

    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", ({ request }) => {
        auths.push(request.headers.get("Authorization"));
        if (auths.length === 1) {
          return HttpResponse.json(
            { codigo: "NO_AUTENTICADO", mensaje: "Token vencido." },
            { status: 401 },
          );
        }
        return HttpResponse.json({ cotizaciones: [] });
      }),
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({
          access_token: "jwt-renovado",
          expires_in: 3600,
          token_type: "Bearer",
        }),
      ),
    );

    const res = await GET(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones", {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(auths).toEqual(["Bearer jwt-123", "Bearer jwt-renovado"]);
    expect(res.headers.get("set-cookie")).toContain(NOMBRE_COOKIE_SESION_SEGURA);
  });

  it("ante401DelBackConRenovacionFallida_Devuelve401YLimpiaCookie", async () => {
    const cookie = stubProduccionConSesion("refresh-malo");
    let intentosBack = 0;

    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", () => {
        intentosBack += 1;
        return HttpResponse.json(
          { codigo: "NO_AUTENTICADO", mensaje: "Token vencido." },
          { status: 401 },
        );
      }),
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ error: "invalid_grant" }, { status: 400 }),
      ),
    );

    const res = await GET(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones", {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
    );

    expect(res.status).toBe(401);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(intentosBack).toBe(1);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
