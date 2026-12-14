// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { config as configMiddleware, middleware } from "@/middleware";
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
    expect(nonce1.length).toBeGreaterThanOrEqual(20);
    expect(Buffer.from(nonce1, "base64")).toHaveLength(16);

    vi.stubEnv("NODE_ENV", "production");
    const cspProdPorDefecto = construirCsp(nonce1);
    const cspProd = construirCsp(nonce1, true);
    expect(cspProdPorDefecto).toBe(cspProd);
    expect(cspProd.split("; ")).toHaveLength(10);
    expect(cspProd).toContain("default-src 'self'");
    expect(cspProd).toContain(`script-src 'self' 'nonce-${nonce1}' 'strict-dynamic'`);
    expect(cspProd).not.toContain("'unsafe-eval'");
    expect(cspProd).toContain("style-src 'self' 'unsafe-inline'");
    expect(cspProd).toContain("img-src 'self' data: blob:");
    expect(cspProd).toContain("font-src 'self' data:");
    expect(cspProd).toContain("connect-src 'self'");
    expect(cspProd).toContain("frame-ancestors 'none'");
    expect(cspProd).toContain("object-src 'none'");
    expect(cspProd).toContain("base-uri 'self'");
    expect(cspProd).toContain("form-action 'self'");

    const headersProdDefecto = new Headers();
    aplicarEncabezadosSeguridad(headersProdDefecto, nonce1);
    expect(headersProdDefecto.get("Content-Security-Policy")).toBe(cspProd);

    vi.stubEnv("NODE_ENV", "test");
    const cspDevPorDefecto = construirCsp(nonce1);
    const cspDev = construirCsp(nonce1, false);
    expect(cspDevPorDefecto).toBe(cspDev);
    expect(cspDev).toContain(`script-src 'self' 'nonce-${nonce1}' 'unsafe-eval' 'unsafe-inline'`);

    const headersDevDefecto = new Headers();
    aplicarEncabezadosSeguridad(headersDevDefecto, nonce1);
    expect(headersDevDefecto.get("Content-Security-Policy")).toBe(cspDev);

    const headers = new Headers();
    aplicarEncabezadosSeguridad(headers, nonce1, true);
    expect(headers.get("Content-Security-Policy")).toBe(cspProd);
    expect(headers.get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });

  it("validarOrigenMutacion_RechazaOrigenAjenoYPermitePropio", () => {
    const getReq = new Request("https://app.ejemplo.com/api/catalogo", { method: "GET" });
    expect(validarOrigenMutacion(getReq)).toBe(true);

    for (const metodo of ["POST", "PUT", "PATCH", "DELETE"]) {
      const mutacionAjena = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
        method: metodo,
        headers: { origin: "https://atacante.com" },
      });
      expect(validarOrigenMutacion(mutacionAjena)).toBe(false);
    }

    const postMinusculas = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
      method: "post",
      headers: { origin: "https://app.ejemplo.com" },
    });
    expect(validarOrigenMutacion(postMinusculas)).toBe(true);

    const postMismoOrigenPorUrl = {
      method: "POST",
      headers: new Headers({ origin: "https://app.ejemplo.com" }),
      url: "https://app.ejemplo.com/api/cotizaciones/borradores",
    };
    expect(validarOrigenMutacion(postMismoOrigenPorUrl)).toBe(true);

    const postInvalido = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
      method: "POST",
      headers: { origin: "no-es-url" },
    });
    expect(validarOrigenMutacion(postInvalido)).toBe(false);

    const postSameSiteSinOrigin = new Request("https://app.ejemplo.com/api/cotizaciones/borradores", {
      method: "POST",
      headers: { "sec-fetch-site": "same-origin" },
    });
    expect(validarOrigenMutacion(postSameSiteSinOrigin)).toBe(true);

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
    expect(validarOrigenMutacion(postConAppBaseUrl, "no-es-url")).toBe(true);

    const postSoloHost = new Request("http://127.0.0.1:3000/api/cotizaciones/borradores", {
      method: "POST",
      headers: { origin: "http://proxy.local", host: "proxy.local", "x-forwarded-proto": "http" },
    });
    expect(validarOrigenMutacion(postSoloHost)).toBe(true);

    const postSoloAppBaseUrl = {
      method: "POST",
      headers: new Headers({ origin: "https://main.amplifyapp.com" }),
    };
    expect(validarOrigenMutacion(postSoloAppBaseUrl, "https://main.amplifyapp.com")).toBe(true);
    expect(validarOrigenMutacion(postSoloAppBaseUrl, "invalida")).toBe(false);
    expect(
      validarOrigenMutacion({
        method: "POST",
        headers: new Headers({ origin: "https://otra.ejemplo.com" }),
        url: "https://app.ejemplo.com/api",
      }),
    ).toBe(false);
  });

  it("esRutaPrivada_DetectaCotizarYCotizaciones", () => {
    expect(esRutaPrivada("/cotizar")).toBe(true);
    expect(esRutaPrivada("/cotizar/algo")).toBe(true);
    expect(esRutaPrivada("/cotizaciones/01ABC")).toBe(true);
    expect(esRutaPrivada("/perfil")).toBe(true);
    expect(esRutaPrivada("/perfil/editar")).toBe(true);
    expect(esRutaPrivada("/sesion-cerrada")).toBe(false);
    expect(esRutaPrivada("/")).toBe(false);
    expect(configMiddleware.matcher).toEqual([
      {
        source: "/((?!_next/static|_next/image|favicon.ico).*)",
        missing: [
          { type: "header", key: "next-router-prefetch" },
          { type: "header", key: "purpose", value: "prefetch" },
        ],
      },
    ]);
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

    const nonce = res.headers.get("x-middleware-request-x-nonce");
    expect(nonce).toBeTruthy();
    expect(res.headers.get("x-middleware-request-content-security-policy")).toBe(
      res.headers.get("Content-Security-Policy"),
    );
    expect(res.headers.get("Content-Security-Policy")).toBe(construirCsp(nonce!, true));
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

  it("CA_008_10_PermissionsPolicyMicrofonoSoloEnRutasDeCotizacion", () => {
    vi.stubEnv("NODE_ENV", "test");

    expect(
      middleware(new NextRequest("http://localhost:3000/cotizar")).headers.get("Permissions-Policy"),
    ).toBe("camera=(), microphone=(self), geolocation=()");
    expect(
      middleware(new NextRequest("http://localhost:3000/cotizaciones/01ABC")).headers.get(
        "Permissions-Policy",
      ),
    ).toBe("camera=(), microphone=(self), geolocation=()");
    expect(
      middleware(new NextRequest("http://localhost:3000/")).headers.get("Permissions-Policy"),
    ).toBe("camera=(), microphone=(), geolocation=()");
    expect(
      middleware(new NextRequest("http://localhost:3000/catalogo")).headers.get(
        "Permissions-Policy",
      ),
    ).toBe("camera=(), microphone=(), geolocation=()");
    expect(
      middleware(new NextRequest("http://localhost:3000/c/abc")).headers.get("Permissions-Policy"),
    ).toBe("camera=(), microphone=(), geolocation=()");
  });
});
