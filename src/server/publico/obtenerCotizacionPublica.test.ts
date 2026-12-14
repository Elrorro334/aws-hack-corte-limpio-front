// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";
import { esRutaPrivada } from "@/server/seguridad/cookiesConstantes";
import {
  LIMITE_PUBLICO_MAX,
  extraerIpCliente,
  reiniciarLimitePublico,
  verificarLimitePublico,
} from "@/server/seguridad/limiteIp";
import { obtenerCotizacionPublica } from "./obtenerCotizacionPublica";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
  reiniciarLimitePublico();
});
afterAll(() => server.close());

const TOKEN_VALIDO = "A".repeat(43);

describe("server/publico, limiteIp y middleware /c/* (T-009, CA-007-13)", () => {
  it("rechazaTokenInvalidoSinLlamarAlBackYMapeaEstados", async () => {
    vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");

    // Token inválido: MSW lanzaría error si se hiciera fetch
    expect(await obtenerCotizacionPublica("corto")).toEqual({ estado: "no_disponible" });
    expect(await obtenerCotizacionPublica(`${"A".repeat(42)}!`)).toEqual({
      estado: "no_disponible",
    });
    expect(await obtenerCotizacionPublica(`X${TOKEN_VALIDO}`)).toEqual({ estado: "no_disponible" });
    expect(await obtenerCotizacionPublica(`${TOKEN_VALIDO}X`)).toEqual({ estado: "no_disponible" });

    let acceptRecibido: string | null = null;
    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN_VALIDO}`, ({ request }) => {
        acceptRecibido = request.headers.get("Accept");
        return HttpResponse.json({
          folio: "CL-01ABCDEF",
          emitidaEn: "2026-12-13T18:00:00Z",
          vigenteHasta: "2026-12-28",
          taller: { nombre: "Vidriería Norte" },
          cliente: "Sra. López",
          partidas: [],
          totales: { subtotal: 100, ivaTasa: 0.16, iva: 16, total: 116, moneda: "MXN" },
        });
      }),
    );
    const ok = await obtenerCotizacionPublica(TOKEN_VALIDO);
    expect(ok.estado).toBe("ok");
    expect(acceptRecibido).toBe("application/json");

    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN_VALIDO}`, () =>
        HttpResponse.json({ codigo: "ENLACE_NO_DISPONIBLE", mensaje: "No" }, { status: 404 }),
      ),
    );
    expect(await obtenerCotizacionPublica(TOKEN_VALIDO)).toEqual({ estado: "no_disponible" });

    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN_VALIDO}`, () =>
        HttpResponse.json(
          { codigo: "LIMITE_EXCEDIDO", mensaje: "Mucho" },
          { status: 429, headers: { "Retry-After": "45" } },
        ),
      ),
    );
    expect(await obtenerCotizacionPublica(TOKEN_VALIDO)).toEqual({
      estado: "limite_excedido",
      reintentarEnSegundos: 45,
    });

    // 429 sin Retry-After o con 0 usa fallback 60
    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN_VALIDO}`, () =>
        HttpResponse.json(
          { codigo: "LIMITE_EXCEDIDO", mensaje: "Mucho" },
          { status: 429, headers: { "Retry-After": "0" } },
        ),
      ),
    );
    expect(await obtenerCotizacionPublica(TOKEN_VALIDO)).toEqual({
      estado: "limite_excedido",
      reintentarEnSegundos: 60,
    });
    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN_VALIDO}`, () =>
        HttpResponse.json({ codigo: "LIMITE_EXCEDIDO", mensaje: "Mucho" }, { status: 429 }),
      ),
    );
    expect(await obtenerCotizacionPublica(TOKEN_VALIDO)).toEqual({
      estado: "limite_excedido",
      reintentarEnSegundos: 60,
    });

    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN_VALIDO}`, () =>
        HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Boom" }, { status: 500 }),
      ),
    );
    expect(await obtenerCotizacionPublica(TOKEN_VALIDO)).toEqual({ estado: "error" });

    // Error de red (catch) -> estado error
    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN_VALIDO}`, () =>
        HttpResponse.error(),
      ),
    );
    expect(await obtenerCotizacionPublica(TOKEN_VALIDO)).toEqual({ estado: "error" });
  });

  it("CA_007_13_LimitePublicoPermite60YBloquea61ConRetryAfter", () => {
    const base = 1_700_000_000_000;
    for (let i = 0; i < LIMITE_PUBLICO_MAX; i += 1) {
      expect(verificarLimitePublico("203.0.113.10", base + i * 100).permitido).toBe(true);
    }
    const bloqueada = verificarLimitePublico("203.0.113.10", base + 6_500);
    expect(bloqueada.permitido).toBe(false);
    // masAntigua = base, ventana = 300_000 -> restante = 293_500 -> ceil = 294 s
    expect(bloqueada.reintentarEnSegundos).toBe(294);

    // Restante muy pequeño usa mínimo 1 s
    const casiVencida = verificarLimitePublico("203.0.113.10", base + 299_800);
    expect(casiVencida.permitido).toBe(false);
    expect(casiVencida.reintentarEnSegundos).toBe(1);

    // Exactamente en base + 300_000 la marca más antigua ya caducó (> corte)
    expect(verificarLimitePublico("203.0.113.10", base + 300_000).permitido).toBe(true);

    // Otra IP no se ve afectada
    expect(verificarLimitePublico("203.0.113.11", base + 6_500).permitido).toBe(true);

    // reiniciarLimitePublico limpia todos los contadores
    reiniciarLimitePublico();
    expect(verificarLimitePublico("203.0.113.10", base + 6_500).permitido).toBe(true);

    // Evicción de la IP más antigua al llegar a MAX_IPS_SEGUIDAS (10_000)
    reiniciarLimitePublico();
    for (let i = 0; i < 60; i += 1) {
      verificarLimitePublico("ip-primera", base + i);
    }
    expect(verificarLimitePublico("ip-primera", base + 100).permitido).toBe(false);
    for (let j = 1; j < 10_000; j += 1) {
      verificarLimitePublico(`ip-${j}`, base + 200);
    }
    // Insertar la 10_001 evicta "ip-primera"
    expect(verificarLimitePublico("ip-nueva", base + 200).permitido).toBe(true);
    expect(verificarLimitePublico("ip-primera", base + 200).permitido).toBe(true);

    expect(extraerIpCliente(new Headers({ "x-forwarded-for": "  198.51.100.1 , 10.0.0.1" }))).toBe(
      "198.51.100.1",
    );
    expect(extraerIpCliente(new Headers({ "x-forwarded-for": "   ", "x-real-ip": " 198.51.100.2 " }))).toBe(
      "198.51.100.2",
    );
    expect(extraerIpCliente(new Headers({ "x-real-ip": "   " }))).toBe("desconocida");
    expect(extraerIpCliente(new Headers())).toBe("desconocida");
  });

  it("middleware_EnRutaPublica_NoExigeSesionYAplicaNoReferrerNoIndexNoStore", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
    vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
    vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
    vi.stubEnv("AUTH_SESSION_SECRET", "12345678901234567890123456789012");

    expect(esRutaPrivada(`/c/${TOKEN_VALIDO}`)).toBe(false);

    const req = new NextRequest(`https://app.ejemplo.com/c/${TOKEN_VALIDO}`);
    const res = middleware(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow, noarchive");
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(res.headers.get("Content-Security-Policy")).toContain("'strict-dynamic'");
  });
});
