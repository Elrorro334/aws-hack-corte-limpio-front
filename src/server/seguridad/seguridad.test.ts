// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";
import {
  NOMBRE_COOKIE_LOGOUT,
  NOMBRE_COOKIE_SESION_SEGURA,
  esRutaPrivada,
} from "./cookiesConstantes";
import { aplicarEncabezadosSeguridad, construirCsp, generarNonce } from "./encabezados";
import { validarOrigenMutacion } from "./origen";

describe("server/seguridad y middleware", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("encabezados_GeneraNonceYCspEstrictaEnProduccion", () => {
    const nonce1 = generarNonce();
    const nonce2 = generarNonce();
    expect(nonce1).not.toBe(nonce2);

    const cspProd = construirCsp(nonce1, true);
    expect(cspProd).toContain(`'nonce-${nonce1}'`);
    expect(cspProd).toContain("'strict-dynamic'");
    expect(cspProd).toContain("frame-ancestors 'none'");

    const cspDev = construirCsp(nonce1, false);
    expect(cspDev).toContain("'unsafe-eval'");

    const headers = new Headers();
    aplicarEncabezadosSeguridad(headers, nonce1, true);
    expect(headers.get("Strict-Transport-Security")).toContain("preload");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });

  it("validarOrigenMutacion_RechazaOrigenAjenoYPermitePropio", () => {
    const getReq = new Request("https://app.ejemplo.com/api/catalogo", { method: "GET" });
    expect(validarOrigenMutacion(getReq)).toBe(true);

    const postMismoOrigen = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
      method: "POST",
      headers: { origin: "https://app.ejemplo.com" },
    });
    expect(validarOrigenMutacion(postMismoOrigen)).toBe(true);

    const postAjeno = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
      method: "POST",
      headers: { origin: "https://atacante.com" },
    });
    expect(validarOrigenMutacion(postAjeno)).toBe(false);

    const postInvalido = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
      method: "POST",
      headers: { origin: "no-es-url" },
    });
    expect(validarOrigenMutacion(postInvalido)).toBe(false);

    const postCrossSiteSinOrigin = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(validarOrigenMutacion(postCrossSiteSinOrigin)).toBe(false);

    const postConAppBaseUrl = new Request("http://127.0.0.1:3000/api/cotizaciones/borradores", {
      method: "POST",
      headers: { origin: "https://main.amplifyapp.com", "x-forwarded-host": "main.amplifyapp.com" },
    });
    expect(validarOrigenMutacion(postConAppBaseUrl, "https://main.amplifyapp.com")).toBe(true);
  });

  it("esRutaPrivada_DetectaCotizarYCotizaciones", () => {
    expect(esRutaPrivada("/cotizar")).toBe(true);
    expect(esRutaPrivada("/cotizaciones/01ABC")).toBe(true);
    expect(esRutaPrivada("/sesion-cerrada")).toBe(false);
  });

  it("middleware_EnCognitoSinSesion_RedirigeALoginConReturnTo", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
    vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
    vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
    vi.stubEnv("AUTH_SESSION_SECRET", "12345678901234567890123456789012");

    const req = new NextRequest("https://app.ejemplo.com/cotizar?ej=1");
    const res = middleware(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://app.ejemplo.com/api/auth/login?returnTo=%2Fcotizar%3Fej%3D1",
    );
    expect(res.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });

  it("middleware_ConSesionValida_InyectaNonceYEncabezados", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
    vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
    vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
    vi.stubEnv("AUTH_SESSION_SECRET", "12345678901234567890123456789012");

    const req = new NextRequest("https://app.ejemplo.com/cotizaciones/01ABC", {
      headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=cifrada` },
    });
    const res = middleware(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Security-Policy")).toContain("'strict-dynamic'");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("middleware_ModoLocal_PermiteYSoloRedirigeSiCerroSesion", () => {
    vi.stubEnv("NODE_ENV", "test");

    const reqNormal = new NextRequest("http://localhost:3000/cotizar");
    expect(middleware(reqNormal).status).toBe(200);

    const reqLogout = new NextRequest("http://localhost:3000/cotizar", {
      headers: { cookie: `${NOMBRE_COOKIE_LOGOUT}=1` },
    });
    expect(middleware(reqLogout).status).toBe(307);
  });
});
