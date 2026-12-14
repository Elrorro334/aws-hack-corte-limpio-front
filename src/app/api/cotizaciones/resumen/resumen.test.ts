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

describe("BFF GET /api/cotizaciones/resumen (T-005)", () => {
  it("sinSesionResponde401ConNoStoreSinLlamarAlBack", async () => {
    stubProduccionConSesion();

    const res = await GET(new NextRequest("https://app.ejemplo.com/api/cotizaciones/resumen"));

    expect(res.status).toBe(401);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("conSesionRespondeResumenNoStoreYRenuevaUnaVezAnte401", async () => {
    const cookie = stubProduccionConSesion("ref-ok");
    const auths: Array<string | null> = [];

    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones/resumen", ({ request }) => {
        auths.push(request.headers.get("Authorization"));
        if (auths.length === 1) {
          return HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "Vencido" }, { status: 401 });
        }
        return HttpResponse.json({
          activas: 12,
          archivadas: 2,
          porCompletar: 3,
          completo: true,
          mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" },
        });
      }),
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "jwt-nuevo", expires_in: 3600 }),
      ),
    );

    const res = await GET(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/resumen", {
        headers: {
          origin: "https://otro.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
      }),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(auths).toEqual(["Bearer jwt-123", "Bearer jwt-nuevo"]);
    expect(await res.json()).toEqual({
      activas: 12,
      archivadas: 2,
      porCompletar: 3,
      completo: true,
      mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" },
    });
  });
});
