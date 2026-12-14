// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";

const redirectMock = vi.fn((destino: string) => {
  throw new Error(`NEXT_REDIRECT:${destino}`);
});

const cookiesStore = new Map<string, string>();
const cookiesMock = vi.fn(async () => ({
  get: (nombre: string) => {
    const value = cookiesStore.get(nombre);
    return value !== undefined ? { name: nombre, value } : undefined;
  },
}));

vi.mock("next/navigation", () => ({
  redirect: (destino: string) => redirectMock(destino),
}));

vi.mock("next/headers", () => ({
  cookies: () => cookiesMock(),
}));

import { obtenerCatalogoPersonal } from "./obtenerCatalogoPersonal";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  cookiesStore.clear();
  redirectMock.mockClear();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

const SECRETO = "12345678901234567890123456789012";

function configurarProduccion() {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");
  cookiesStore.set(
    NOMBRE_COOKIE_SESION_SEGURA,
    cifrarValor(
      { accessToken: "jwt-cat", expiresAt: Date.now() + 60_000, modo: "cognito" },
      SECRETO,
    ),
  );
}

describe("server/catalogo/obtenerCatalogoPersonal", () => {
  it("devuelveCatalogo200_DisponibleFalseEn404_Redirige401YLanza500", async () => {
    configurarProduccion();

    server.use(
      http.get("https://api.ejemplo.com/v1/catalogo/personal", () =>
        HttpResponse.json({ materiales: [], limites: { propios: 0, maximoPropios: 200 } }),
      ),
    );
    expect(await obtenerCatalogoPersonal()).toEqual({
      disponible: true,
      catalogo: { materiales: [], limites: { propios: 0, maximoPropios: 200 } },
    });

    // CA-006-11: 404 del back devuelve disponible: false
    server.use(
      http.get("https://api.ejemplo.com/v1/catalogo/personal", () =>
        HttpResponse.json({ message: "Not Found" }, { status: 404 }),
      ),
    );
    expect(await obtenerCatalogoPersonal()).toEqual({ disponible: false });

    // 401 redirige a /sesion-cerrada
    server.use(
      http.get("https://api.ejemplo.com/v1/catalogo/personal", () =>
        HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "No" }, { status: 401 }),
      ),
    );
    await expect(obtenerCatalogoPersonal()).rejects.toThrow("NEXT_REDIRECT:/sesion-cerrada");

    // 500 lanza error
    server.use(
      http.get("https://api.ejemplo.com/v1/catalogo/personal", () =>
        HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Fallo" }, { status: 500 }),
      ),
    );
    await expect(obtenerCatalogoPersonal()).rejects.toThrow(
      "No fue posible cargar tu catálogo personal.",
    );
  });
});
