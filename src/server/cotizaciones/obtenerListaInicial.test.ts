// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import {
  NOMBRE_COOKIE_LOGOUT,
  NOMBRE_COOKIE_SESION_SEGURA,
} from "@/server/seguridad/cookiesConstantes";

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

import { obtenerListaInicial } from "./obtenerListaInicial";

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

function configurarProduccion(opts?: {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  sinCookie?: boolean;
}) {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");

  if (!opts?.sinCookie) {
    const valor = cifrarValor(
      {
        accessToken: opts?.accessToken ?? "jwt-123",
        ...(opts?.refreshToken ? { refreshToken: opts.refreshToken } : {}),
        expiresAt: opts?.expiresAt ?? Date.now() + 60_000,
        modo: "cognito",
      },
      SECRETO,
    );
    cookiesStore.set(NOMBRE_COOKIE_SESION_SEGURA, valor);
  }
}

describe("server/cotizaciones/obtenerListaInicial", () => {
  it("pidePrimeraPaginaConNoStoreYDevuelveDatosDelBack", async () => {
    configurarProduccion();
    let urlRecibida = "";
    let authRecibido: string | null = null;
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", ({ request }) => {
        urlRecibida = request.url;
        authRecibido = request.headers.get("Authorization");
        return HttpResponse.json({
          cotizaciones: [
            {
              id: "01JF0000000000000000000001",
              cliente: "Sra. López",
              descripcionCorta: "2 ventanas",
              estado: "borrador",
              archivada: false,
              numeroPartidas: 1,
              partidasPendientes: 0,
              total: 1160,
              moneda: "MXN",
              creadaEn: "2026-12-13T10:00:00Z",
              actualizadaEn: null,
            },
          ],
          siguienteCursor: "cur-1",
        });
      }),
    );

    try {
      const datos = await obtenerListaInicial({ archivadas: false });

      expect(urlRecibida).toBe("https://api.ejemplo.com/v1/cotizaciones?limite=20&archivadas=false");
      expect(authRecibido).toBe("Bearer jwt-123");
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("/v1/cotizaciones"),
        expect.objectContaining({ cache: "no-store" }),
      );
      expect(datos.cotizaciones).toHaveLength(1);
      expect(datos.siguienteCursor).toBe("cur-1");
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("CA_004_14_SinSesionOConRefreshFallidoRedirigeASesionCerrada", async () => {
    configurarProduccion({ sinCookie: true });
    await expect(obtenerListaInicial({ archivadas: false })).rejects.toThrow(
      "NEXT_REDIRECT:/sesion-cerrada",
    );

    configurarProduccion({
      accessToken: "jwt-expirado",
      refreshToken: "ref-invalido",
      expiresAt: Date.now() - 10_000,
    });
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ error: "invalid_grant" }, { status: 400 }),
      ),
    );
    await expect(obtenerListaInicial({ archivadas: true })).rejects.toThrow(
      "NEXT_REDIRECT:/sesion-cerrada",
    );
  });

  it("conAccessExpiradoYRefreshValidoRenuevaYObtieneLista", async () => {
    configurarProduccion({
      accessToken: "jwt-expirado",
      refreshToken: "ref-valido",
      expiresAt: Date.now() - 10_000,
    });
    let authRecibido: string | null = null;
    let urlRecibida = "";
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({
          access_token: "jwt-nuevo",
          expires_in: 3600,
          token_type: "Bearer",
        }),
      ),
      http.get("https://api.ejemplo.com/v1/cotizaciones", ({ request }) => {
        urlRecibida = request.url;
        authRecibido = request.headers.get("Authorization");
        return HttpResponse.json({ cotizaciones: [] });
      }),
    );

    const datos = await obtenerListaInicial({ archivadas: true });
    expect(urlRecibida).toBe("https://api.ejemplo.com/v1/cotizaciones?limite=20&archivadas=true");
    expect(authRecibido).toBe("Bearer jwt-nuevo");
    expect(datos.cotizaciones).toEqual([]);
  });

  it("ante500DelBackLanzaErrorParaErrorBoundary", async () => {
    configurarProduccion();
    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", () =>
        HttpResponse.json(
          { codigo: "ERROR_INTERNO", mensaje: "Falla", solicitudId: "req-500" },
          { status: 500 },
        ),
      ),
    );

    await expect(obtenerListaInicial({ archivadas: false })).rejects.toThrow(
      "No fue posible cargar las cotizaciones.",
    );
  });

  it("manejaCookieCorrupta_SinRefresh_401DelBackYModoLocal", async () => {
    // Cookie corrupta redirige a /sesion-cerrada
    configurarProduccion({ sinCookie: true });
    cookiesStore.set(NOMBRE_COOKIE_SESION_SEGURA, "corrupta");
    await expect(obtenerListaInicial({ archivadas: false })).rejects.toThrow(
      "NEXT_REDIRECT:/sesion-cerrada",
    );

    // Expirada sin refreshToken redirige a /sesion-cerrada
    configurarProduccion({
      accessToken: "jwt-exp",
      expiresAt: Date.now() - 10_000,
    });
    await expect(obtenerListaInicial({ archivadas: false })).rejects.toThrow(
      "NEXT_REDIRECT:/sesion-cerrada",
    );

    // 401 del back sin refreshToken redirige a /sesion-cerrada
    configurarProduccion();
    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", () =>
        HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "No" }, { status: 401 }),
      ),
    );
    await expect(obtenerListaInicial({ archivadas: false })).rejects.toThrow(
      "NEXT_REDIRECT:/sesion-cerrada",
    );

    // Modo local sin cookie usa sesión efímera; con cookie de logout redirige
    vi.unstubAllEnvs();
    cookiesStore.clear();
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
    let authLocal: string | null = null;
    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", ({ request }) => {
        authLocal = request.headers.get("Authorization");
        return HttpResponse.json({ cotizaciones: [] });
      }),
    );
    const datosLocal = await obtenerListaInicial({ archivadas: false });
    expect(authLocal).toBeNull();
    expect(datosLocal.cotizaciones).toEqual([]);

    cookiesStore.set(NOMBRE_COOKIE_LOGOUT, "1");
    await expect(obtenerListaInicial({ archivadas: false })).rejects.toThrow(
      "NEXT_REDIRECT:/sesion-cerrada",
    );

    // Frontera exacta expiresAt === Date.now() renueva el token en Cognito
    vi.useFakeTimers();
    try {
      const ahora = new Date("2026-12-13T18:00:00Z");
      vi.setSystemTime(ahora);
      configurarProduccion({
        accessToken: "jwt-borde",
        refreshToken: "ref-borde",
        expiresAt: ahora.getTime(),
      });
      let authBorde: string | null = null;
      server.use(
        http.post("https://auth.ejemplo.com/oauth2/token", () =>
          HttpResponse.json({ access_token: "jwt-renovado-borde", expires_in: 3600 }),
        ),
        http.get("https://api.ejemplo.com/v1/cotizaciones", ({ request }) => {
          authBorde = request.headers.get("Authorization");
          return HttpResponse.json({ cotizaciones: [] });
        }),
      );
      await obtenerListaInicial({ archivadas: false });
      expect(authBorde).toBe("Bearer jwt-renovado-borde");
    } finally {
      vi.useRealTimers();
    }
  });

  it("conFiltrosActivosUsaPostBusquedasYPropagarErroresY401", async () => {
    configurarProduccion();
    let cuerpoRecibido: unknown = null;

    server.use(
      http.post("https://api.ejemplo.com/v1/cotizaciones/busquedas", async ({ request }) => {
        cuerpoRecibido = await request.json();
        return HttpResponse.json({
          cotizaciones: [
            {
              id: "01JF0000000000000000000009",
              cliente: "Sr. Pérez",
              descripcionCorta: "Puerta abatible",
              estado: "borrador",
              archivada: false,
              numeroPartidas: 1,
              partidasPendientes: 1,
              total: 2500,
              moneda: "MXN",
              creadaEn: "2026-12-10T10:00:00Z",
              actualizadaEn: null,
            },
          ],
          siguienteCursor: "cur-busq",
          revisionCompleta: false,
        });
      }),
    );

    const res = await obtenerListaInicial({
      archivadas: false,
      estado: "por_completar",
      desde: "2026-12-01",
      hasta: "2026-12-13",
    });

    expect(cuerpoRecibido).toEqual({
      archivadas: false,
      limite: 20,
      estado: "por_completar",
      desde: "2026-12-01",
      hasta: "2026-12-13",
    });
    expect(res.cotizaciones).toHaveLength(1);
    expect(res.siguienteCursor).toBe("cur-busq");
    expect(res.revisionCompleta).toBe(false);

    // Solo desde: no debe mandar estado ni hasta en el cuerpo POST
    cuerpoRecibido = null;
    await obtenerListaInicial({ archivadas: true, estado: "todas", desde: "2026-12-01" });
    expect(cuerpoRecibido).toEqual({
      archivadas: true,
      limite: 20,
      desde: "2026-12-01",
    });

    // Solo estado: manda POST con estado sin desde ni hasta
    cuerpoRecibido = null;
    await obtenerListaInicial({ archivadas: false, estado: "completas" });
    expect(cuerpoRecibido).toEqual({
      archivadas: false,
      limite: 20,
      estado: "completas",
    });

    // estado === "todas" sin fechas sigue usando GET /v1/cotizaciones
    let usoGet = false;
    server.use(
      http.get("https://api.ejemplo.com/v1/cotizaciones", () => {
        usoGet = true;
        return HttpResponse.json({ cotizaciones: [] });
      }),
    );
    await obtenerListaInicial({ archivadas: false, estado: "todas" });
    expect(usoGet).toBe(true);

    // 401 en POST /v1/cotizaciones/busquedas redirige a /sesion-cerrada
    server.use(
      http.post("https://api.ejemplo.com/v1/cotizaciones/busquedas", () =>
        HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "No" }, { status: 401 }),
      ),
    );
    await expect(
      obtenerListaInicial({ archivadas: false, desde: "2026-12-01" }),
    ).rejects.toThrow("NEXT_REDIRECT:/sesion-cerrada");

    // 500 en POST /v1/cotizaciones/busquedas lanza error para ErrorBoundary
    server.use(
      http.post("https://api.ejemplo.com/v1/cotizaciones/busquedas", () =>
        HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Falla" }, { status: 500 }),
      ),
    );
    await expect(
      obtenerListaInicial({ archivadas: false, hasta: "2026-12-13" }),
    ).rejects.toThrow("No fue posible cargar las cotizaciones.");
  });
});
