import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as callbackGet } from "@/app/api/auth/callback/route";
import { GET as loginGet } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as refreshPost } from "@/app/api/auth/refresh/route";
import SesionCerradaPage from "@/app/sesion-cerrada/page";
import {
  NOMBRE_COOKIE_LOGOUT,
  NOMBRE_COOKIE_PKCE_SEGURA,
  NOMBRE_COOKIE_SESION_SEGURA,
} from "../seguridad/cookiesConstantes";
import { generarPkce, sanitizarReturnTo } from "./cognito";
import { cifrarValor, descifrarValor, esPeticionHttps, nombreCookieSesion } from "./cookies";
import { leerSesion } from "./sesion";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

function stubCognito() {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "client-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", "12345678901234567890123456789012");
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");
}

describe("server/auth y rutas /api/auth/*", () => {
  it("cookies_CifraYDescifraCorrectamente_RechazaManipulacion", () => {
    const secreto = "12345678901234567890123456789012";
    const token = cifrarValor({ sub: "u1" }, secreto);
    expect(descifrarValor<{ sub: string }>(token, secreto)).toEqual({ sub: "u1" });
    expect(descifrarValor(token, "otro-secreto-distinto-123456789012")).toBeNull();
    expect(descifrarValor("invalido", secreto)).toBeNull();
    expect(descifrarValor("aa.bb.cc", secreto)).toBeNull();

    expect(nombreCookieSesion(true)).toBe(NOMBRE_COOKIE_SESION_SEGURA);
    expect(nombreCookieSesion(false)).toBe("corte-limpio-sesion");
    expect(
      esPeticionHttps({
        url: "http://localhost:3000",
        headers: new Headers({ "x-forwarded-proto": "https" }),
      }),
    ).toBe(true);
  });

  it("sanitizarReturnTo_PrevieneOpenRedirect", () => {
    expect(sanitizarReturnTo("/cotizaciones/123")).toBe("/cotizaciones/123");
    expect(sanitizarReturnTo("//evil.com")).toBe("/cotizar");
    expect(sanitizarReturnTo("/\\evil.com")).toBe("/cotizar");
    expect(sanitizarReturnTo("https://evil.com")).toBe("/cotizar");
    expect(sanitizarReturnTo(null)).toBe("/cotizar");
  });

  it("flujoCognito_LoginCallbackRefreshYLogout", async () => {
    stubCognito();

    const loginReq = new NextRequest("https://app.ejemplo.com/api/auth/login?returnTo=/cotizaciones/01A");
    const loginRes = await loginGet(loginReq);
    expect(loginRes.status).toBe(307);
    const location = loginRes.headers.get("location") ?? "";
    expect(location).toContain("https://auth.ejemplo.com/oauth2/authorize");
    expect(location).toContain("code_challenge_method=S256");
    expect(new URL(location).searchParams.get("scope")).toBe("openid email profile");

    const pkceCookie = loginRes.cookies.get(NOMBRE_COOKIE_PKCE_SEGURA)?.value ?? "";
    expect(pkceCookie.length).toBeGreaterThan(10);

    const state = new URL(location).searchParams.get("state")!;
    let tokenBody = "";
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", async ({ request }) => {
        tokenBody = await request.text();
        return HttpResponse.json({
          access_token: "acc-1",
          refresh_token: "ref-1",
          expires_in: 3600,
        });
      }),
    );

    const cbReq = new NextRequest(`https://app.ejemplo.com/api/auth/callback?code=abc&state=${state}`, {
      headers: { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceCookie}` },
    });
    const cbRes = await callbackGet(cbReq);
    expect(cbRes.status).toBe(307);
    expect(cbRes.headers.get("location")).toBe("https://app.ejemplo.com/cotizaciones/01A");
    expect(tokenBody).not.toContain("client_secret");

    const sesionCookie = cbRes.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value ?? "";
    expect(sesionCookie.length).toBeGreaterThan(10);

    // También debe poder renovar aunque el access_token de 1h haya expirado si hay refresh_token
    const sesionExpiradaCookie = cifrarValor(
      {
        accessToken: "acc-exp",
        refreshToken: "ref-1",
        expiresAt: Date.now() - 10_000,
        modo: "cognito",
      },
      "12345678901234567890123456789012",
    );

    const reqConSesion = new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
      method: "POST",
      headers: {
        origin: "https://app.ejemplo.com",
        cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${sesionCookie}`,
      },
    });
    expect(leerSesion(reqConSesion)?.accessToken).toBe("acc-1");

    const reqExpirada = new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
      method: "POST",
      headers: {
        origin: "https://app.ejemplo.com",
        cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${sesionExpiradaCookie}`,
      },
    });
    expect(leerSesion(reqExpirada)).toBeNull();

    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({
          access_token: "acc-2",
          expires_in: 3600,
        }),
      ),
    );
    const refExpiradaRes = await refreshPost(reqExpirada);
    expect(refExpiradaRes.status).toBe(200);
    expect(await refExpiradaRes.json()).toEqual({ renovada: true });

    const refRes = await refreshPost(reqConSesion);
    expect(refRes.status).toBe(200);
    expect(await refRes.json()).toEqual({ renovada: true });

    let tokenRevocado = false;
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/revoke", () => {
        tokenRevocado = true;
        return new HttpResponse(null, { status: 200 });
      }),
    );

    const logoutReq = new NextRequest("https://app.ejemplo.com/api/auth/logout", {
      method: "POST",
      headers: {
        origin: "https://app.ejemplo.com",
        cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${sesionCookie}`,
      },
    });
    const logoutRes = await logoutPost(logoutReq);
    expect(logoutRes.status).toBe(200);
    expect(tokenRevocado).toBe(true);
    const logoutJson = (await logoutRes.json()) as { redirectTo: string };
    expect(logoutJson.redirectTo).toContain("https://auth.ejemplo.com/logout");
  });

  it("callbackYRefresh_ManejanErroresYOrigenInvalido", async () => {
    stubCognito();
    const pkce = generarPkce();
    expect(pkce.codeChallenge).not.toBe(pkce.codeVerifier);

    const cbSinParams = new NextRequest("https://app.ejemplo.com/api/auth/callback");
    expect((await callbackGet(cbSinParams)).status).toBe(400);

    const pkceToken = cifrarValor(
      { state: "esperado", codeVerifier: "ver", returnTo: "/cotizar" },
      "12345678901234567890123456789012",
    );
    const cbStateMalo = new NextRequest("https://app.ejemplo.com/api/auth/callback?code=c&state=otro", {
      headers: { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceToken}` },
    });
    expect((await callbackGet(cbStateMalo)).status).toBe(400);

    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ error: "invalid_grant" }, { status: 400 }),
      ),
    );
    const cbFalloToken = new NextRequest("https://app.ejemplo.com/api/auth/callback?code=c&state=esperado", {
      headers: { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceToken}` },
    });
    expect((await callbackGet(cbFalloToken)).status).toBe(401);

    const refreshOrigenMalo = new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
      method: "POST",
      headers: { origin: "https://atacante.com" },
    });
    expect((await refreshPost(refreshOrigenMalo)).status).toBe(403);

    const refreshSinSesion = new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
      method: "POST",
      headers: { origin: "https://app.ejemplo.com" },
    });
    expect((await refreshPost(refreshSinSesion)).status).toBe(401);

    const logoutOrigenMalo = new NextRequest("https://app.ejemplo.com/api/auth/logout", {
      method: "POST",
      headers: { origin: "https://atacante.com" },
    });
    expect((await logoutPost(logoutOrigenMalo)).status).toBe(403);
  });

  it("modoLocal_LoginRefreshLogoutYSesionCerrada", async () => {
    vi.stubEnv("NODE_ENV", "test");

    const loginRes = await loginGet(new NextRequest("http://localhost:3000/api/auth/login"));
    expect(loginRes.status).toBe(307);

    const cbLocal = await callbackGet(new NextRequest("http://localhost:3000/api/auth/callback"));
    expect(cbLocal.status).toBe(307);

    const refLocal = await refreshPost(
      new NextRequest("http://localhost:3000/api/auth/refresh", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(await refLocal.json()).toEqual({ renovada: true });

    const outLocal = await logoutPost(
      new NextRequest("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(await outLocal.json()).toEqual({ ok: true, redirectTo: "/sesion-cerrada" });
    expect(outLocal.cookies.get(NOMBRE_COOKIE_LOGOUT)?.value).toBe("1");

    const reqConLogout = new NextRequest("http://localhost:3000/api/catalogo", {
      headers: { cookie: `${NOMBRE_COOKIE_LOGOUT}=1` },
    });
    expect(leerSesion(reqConLogout)).toBeNull();

    render(SesionCerradaPage());
    expect(screen.getByRole("heading", { name: "Sesión cerrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute(
      "href",
      "/api/auth/login?returnTo=/cotizar",
    );
  });
});
