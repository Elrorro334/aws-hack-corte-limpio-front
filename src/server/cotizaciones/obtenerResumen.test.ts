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

import { obtenerResumen } from "./obtenerResumen";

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

function configurarProduccion(opts?: { sinCookie?: boolean }) {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");

  if (!opts?.sinCookie) {
    const valor = cifrarValor(
      { accessToken: "jwt-123", expiresAt: Date.now() + 60_000, modo: "cognito" },
      SECRETO,
    );
    cookiesStore.set(NOMBRE_COOKIE_SESION_SEGURA, valor);
  }
}

describe("server/cotizaciones/obtenerResumen (T-005)", () => {
  it("pideResumenConNoStoreYDevuelveContadores", async () => {
    configurarProduccion();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones/resumen", () =>
        HttpResponse.json({
          activas: 12,
          archivadas: 1,
          porCompletar: 3,
          completo: true,
          mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" },
        }),
      ),
    );

    try {
      const resumen = await obtenerResumen();
      expect(fetchSpy).toHaveBeenCalledWith(
        "https://api.ejemplo.com/v1/cotizaciones/resumen",
        expect.objectContaining({ cache: "no-store", method: "GET" }),
      );
      expect(resumen.activas).toBe(12);
      expect(resumen.mes.totalCotizado).toBe(45000);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("sinSesionOCon401RedirigeASesionCerradaYCon500LanzaError", async () => {
    configurarProduccion({ sinCookie: true });
    await expect(obtenerResumen()).rejects.toThrow("NEXT_REDIRECT:/sesion-cerrada");

    configurarProduccion();
    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones/resumen", () =>
        HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "No" }, { status: 401 }),
      ),
    );
    await expect(obtenerResumen()).rejects.toThrow("NEXT_REDIRECT:/sesion-cerrada");

    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones/resumen", () =>
        HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Fallo" }, { status: 500 }),
      ),
    );
    await expect(obtenerResumen()).rejects.toThrow("No fue posible cargar el resumen de cotizaciones.");
  });
});
