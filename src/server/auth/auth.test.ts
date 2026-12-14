import { createCipheriv, createHash } from "node:crypto";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest, NextResponse } from "next/server";
import { render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as callbackGet } from "@/app/api/auth/callback/route";
import { GET as loginGet } from "@/app/api/auth/login/route";
import { GET as logoutGet, POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as refreshPost } from "@/app/api/auth/refresh/route";
import SesionCerradaPage from "@/app/(app)/sesion-cerrada/page";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import {
  NOMBRE_COOKIE_LOGOUT,
  NOMBRE_COOKIE_PKCE_LOCAL,
  NOMBRE_COOKIE_PKCE_SEGURA,
  NOMBRE_COOKIE_SESION_LOCAL,
  NOMBRE_COOKIE_SESION_SEGURA,
} from "../seguridad/cookiesConstantes";
import { generarPkce, revocarTokenCognito, sanitizarReturnTo } from "./cognito";
import {
  cifrarValor,
  descifrarValor,
  esPeticionHttps,
  nombreCookiePkce,
  nombreCookieSesion,
  opcionesCookie,
} from "./cookies";
import {
  borrarCookiesSesion,
  DURACION_REFRESH_SEGUNDOS,
  escribirCookieSesion,
  leerSesion,
  obtenerUrlBase,
} from "./sesion";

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
    expect(descifrarValor("a.b.c.d", secreto)).toBeNull();
    expect(descifrarValor("aa.bb.cc", secreto)).toBeNull();
    expect(
      descifrarValor(
        `${Buffer.alloc(12).toString("base64url")}.${Buffer.alloc(10).toString("base64url")}.cc`,
        secreto,
      ),
    ).toBeNull();
    expect(
      descifrarValor(
        `${Buffer.alloc(11).toString("base64url")}.${Buffer.alloc(16).toString("base64url")}.cc`,
        secreto,
      ),
    ).toBeNull();

    const iv = Buffer.alloc(12, 1);
    const clave = createHash("sha256").update(secreto, "utf8").digest();
    const cipher = createCipheriv("aes-256-gcm", clave, iv);
    const cifradoNoJson = Buffer.concat([cipher.update("no-json", "utf8"), cipher.final()]);
    const tagNoJson = cipher.getAuthTag();
    expect(
      descifrarValor(
        `${iv.toString("base64url")}.${tagNoJson.toString("base64url")}.${cifradoNoJson.toString("base64url")}`,
        secreto,
      ),
    ).toBeNull();

    expect(nombreCookieSesion(true)).toBe(NOMBRE_COOKIE_SESION_SEGURA);
    expect(nombreCookieSesion(false)).toBe(NOMBRE_COOKIE_SESION_LOCAL);
    expect(nombreCookiePkce(true)).toBe(NOMBRE_COOKIE_PKCE_SEGURA);
    expect(nombreCookiePkce(false)).toBe(NOMBRE_COOKIE_PKCE_LOCAL);
    expect(
      esPeticionHttps({
        url: "http://localhost:3000",
        headers: new Headers({ "x-forwarded-proto": " HTTPS , http " }),
      }),
    ).toBe(true);
    expect(
      esPeticionHttps({
        url: "https://app.ejemplo.com",
        headers: new Headers({ "x-forwarded-proto": " HTTP " }),
      }),
    ).toBe(false);
    expect(
      esPeticionHttps({
        url: "https://app.ejemplo.com",
        headers: new Headers({ "x-forwarded-proto": "" }),
      }),
    ).toBe(true);
    expect(
      esPeticionHttps({
        url: "http://localhost:3000",
        headers: new Headers(),
      }),
    ).toBe(false);
    expect(opcionesCookie(true, 600)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
      maxAge: 600,
    });
    expect(opcionesCookie(true, 600, "lax")).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
    expect(opcionesCookie(false, 0)).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    });
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["   "],
    ["/\t/evil.com"],
    ["\t/evil"],
    ["/\n/evil.com"],
    ["/\r/evil.com"],
    ["\t/cotizar"],
    ["/\\evil.com"],
    ["/\\evil"],
    ["\\\\evil.com"],
    ["/cotizar\\x"],
    ["//"],
    ["//:"],
    ["//evil"],
    ["//evil.com"],
    ["https://evil"],
    ["https://evil.com"],
    ["javascript:alert(1)"],
    ["evil.com"],
    ["/\u0000/evil.com"],
    ["/\u001f/evil.com"],
    ["/\u007f/evil.com"],
  ])("sanitizarReturnTo_RechazaEntradaInvalida(%j)", (entrada) => {
    expect(sanitizarReturnTo(entrada)).toBe("/cotizaciones");
  });

  it.each([
    ["/cotizaciones", "/cotizaciones"],
    ["/cotizaciones?vista=archivadas", "/cotizaciones?vista=archivadas"],
    ["/cotizar", "/cotizar"],
    [" /cotizar ", "/cotizar"],
    [" /cotizaciones/123 ", "/cotizaciones/123"],
    ["/cotizaciones/01A?x=1#y", "/cotizaciones/01A?x=1#y"],
    ["/a/../cotizaciones/01A", "/cotizaciones/01A"],
    ["/cotizar//", "/cotizar//"],
    ["/cotizar?q=\u0080", "/cotizar?q=%C2%80"],
  ])("sanitizarReturnTo_ConservaRutaInternaValida(%j)", (entrada, esperado) => {
    expect(sanitizarReturnTo(entrada)).toBe(esperado);
  });

  it("login_SanitizaOpenRedirectConTabEnCookiePkce", async () => {
    stubCognito();
    const loginRes = await loginGet(
      new NextRequest("https://app.ejemplo.com/api/auth/login?returnTo=%2F%09%2Fevil.com"),
    );
    expect(loginRes.status).toBe(307);
    const pkceCookie = loginRes.cookies.get(NOMBRE_COOKIE_PKCE_SEGURA)?.value ?? "";
    const pkce = descifrarValor<{ state: string; codeVerifier: string; returnTo: string }>(
      pkceCookie,
      "12345678901234567890123456789012",
    );
    expect(pkce?.returnTo).toBe("/cotizaciones");
  });

  it("obtenerUrlBase_UsaAppBaseUrlOHeadersReenviados", () => {
    expect(
      obtenerUrlBase(new NextRequest("http://127.0.0.1:3000/api/auth/login"), "https://fija.ejemplo.com"),
    ).toBe("https://fija.ejemplo.com");
    expect(
      obtenerUrlBase(
        new NextRequest("http://127.0.0.1:3000/api/auth/login", {
          headers: { "x-forwarded-host": "proxy.ejemplo.com", "x-forwarded-proto": "https" },
        }),
      ),
    ).toBe("https://proxy.ejemplo.com");
    expect(
      obtenerUrlBase(
        new NextRequest("https://app.ejemplo.com/api/auth/login", {
          headers: { "x-forwarded-host": "proxy.ejemplo.com" },
        }),
      ),
    ).toBe("https://proxy.ejemplo.com");
    expect(
      obtenerUrlBase(
        new NextRequest("http://interno:3000/api/auth/login", {
          headers: { "x-forwarded-host": "proxy.ejemplo.com" },
        }),
      ),
    ).toBe("http://proxy.ejemplo.com");
    expect(
      obtenerUrlBase(
        new NextRequest("https://app.ejemplo.com/api/auth/login", {
          headers: { host: "app.ejemplo.com" },
        }),
      ),
    ).toBe("https://app.ejemplo.com");
    expect(
      obtenerUrlBase({
        headers: new Headers(),
        url: "http://127.0.0.1:3000/api/auth/login",
        nextUrl: new URL("http://127.0.0.1:3000/api/auth/login"),
      } as unknown as NextRequest),
    ).toBe("http://127.0.0.1:3000");
  });

  it("flujoCognito_LoginCallbackRefreshYLogout", async () => {
    stubCognito();

    const loginReq = new NextRequest("https://app.ejemplo.com/api/auth/login?returnTo=/cotizaciones/01A");
    const loginRes = await loginGet(loginReq);
    expect(loginRes.status).toBe(307);
    expect(loginRes.headers.get("Cache-Control")).toBe("private, no-store");
    const location = loginRes.headers.get("location") ?? "";
    expect(location).toContain("https://auth.ejemplo.com/oauth2/authorize");
    const authUrl = new URL(location);
    expect(authUrl.searchParams.get("client_id")).toBe("client-1");
    expect(authUrl.searchParams.get("response_type")).toBe("code");
    expect(authUrl.searchParams.get("redirect_uri")).toBe("https://app.ejemplo.com/api/auth/callback");
    expect(authUrl.searchParams.get("code_challenge_method")).toBe("S256");
    expect(authUrl.searchParams.get("code_challenge")?.length).toBeGreaterThan(20);
    expect(authUrl.searchParams.get("scope")).toBe("openid email profile aws.cognito.signin.user.admin");
    expect(authUrl.searchParams.has("prompt")).toBe(false);
    expect(authUrl.searchParams.get("state")?.length).toBeGreaterThan(10);
    expect(authUrl.searchParams.get("nonce")?.length).toBeGreaterThan(10);
    expect(authUrl.searchParams.get("lang")).toBe("es");

    const pkceCookieObj = loginRes.cookies.get(NOMBRE_COOKIE_PKCE_SEGURA);
    const pkceCookie = pkceCookieObj?.value ?? "";
    expect(pkceCookie.length).toBeGreaterThan(10);
    expect(pkceCookieObj?.httpOnly).toBe(true);
    expect(pkceCookieObj?.secure).toBe(true);
    expect(pkceCookieObj?.sameSite).toBe("lax");
    expect(pkceCookieObj?.maxAge).toBe(600);
    expect(pkceCookieObj?.path).toBe("/");

    const state = authUrl.searchParams.get("state")!;
    let tokenBody = "";
    let tokenContentType = "";
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", async ({ request }) => {
        tokenContentType = request.headers.get("content-type") ?? "";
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
    expect(cbRes.status).toBe(200);
    expect(cbRes.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(cbRes.headers.get("Cache-Control")).toBe("private, no-store");
    const cbHtml = await cbRes.text();
    expect(cbHtml).toContain('<meta http-equiv="refresh" content="0;url=/cotizaciones/01A">');
    expect(cbHtml).toContain('href="/cotizaciones/01A"');
    expect(tokenContentType).toContain("application/x-www-form-urlencoded");
    expect(tokenBody).not.toContain("client_secret");
    expect(tokenBody).toContain("grant_type=authorization_code");
    expect(tokenBody).toContain("client_id=client-1");
    expect(tokenBody).toContain("code=abc");
    const bodyParams = new URLSearchParams(tokenBody);
    expect(bodyParams.get("redirect_uri")).toBe("https://app.ejemplo.com/api/auth/callback");
    const expectedChallenge = createHash("sha256")
      .update(bodyParams.get("code_verifier") ?? "", "ascii")
      .digest("base64url");
    expect(authUrl.searchParams.get("code_challenge")).toBe(expectedChallenge);

    const sesionCookieObj = cbRes.cookies.get(NOMBRE_COOKIE_SESION_SEGURA);
    const sesionCookie = sesionCookieObj?.value ?? "";
    expect(sesionCookie.length).toBeGreaterThan(10);
    expect(sesionCookieObj?.sameSite).toBe("strict");
    expect(sesionCookieObj?.maxAge).toBe(DURACION_REFRESH_SEGUNDOS);
    const pkceClear = cbRes.cookies.get(NOMBRE_COOKIE_PKCE_SEGURA);
    expect(pkceClear?.maxAge).toBe(0);
    expect(pkceClear?.value).toBe("");
    expect(pkceClear?.sameSite).toBe("lax");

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

    let refreshBody = "";
    let refreshContentType = "";
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", async ({ request }) => {
        refreshContentType = request.headers.get("content-type") ?? "";
        refreshBody = await request.text();
        return HttpResponse.json({
          access_token: "acc-2",
          expires_in: 3600,
        });
      }),
    );
    const refExpiradaRes = await refreshPost(reqExpirada);
    expect(refExpiradaRes.status).toBe(200);
    expect(await refExpiradaRes.json()).toEqual({ renovada: true });
    expect(refreshContentType).toContain("application/x-www-form-urlencoded");
    expect(refreshBody).not.toContain("client_secret");
    expect(refreshBody).toContain("grant_type=refresh_token");
    expect(refreshBody).toContain("client_id=client-1");
    expect(refreshBody).toContain("refresh_token=ref-1");

    const refRes = await refreshPost(reqConSesion);
    expect(refRes.status).toBe(200);
    expect(await refRes.json()).toEqual({ renovada: true });
    const nuevaSesion = leerSesion(
      new NextRequest("https://app.ejemplo.com/api/catalogo", {
        headers: {
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${refRes.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value}`,
        },
      }),
    );
    expect(nuevaSesion?.accessToken).toBe("acc-2");
    expect(nuevaSesion?.refreshToken).toBe("ref-1");

    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({
          access_token: "acc-3",
          refresh_token: "ref-rotado",
          expires_in: 300,
        }),
      ),
    );
    const refRotadoRes = await refreshPost(reqConSesion);
    expect(refRotadoRes.status).toBe(200);
    const sesionRotada = leerSesion(
      new NextRequest("https://app.ejemplo.com/api/catalogo", {
        headers: {
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${refRotadoRes.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value}`,
        },
      }),
    );
    expect(sesionRotada?.refreshToken).toBe("ref-rotado");
    expect(sesionRotada?.modo).toBe("cognito");
    expect(sesionRotada!.expiresAt).toBeLessThan(Date.now() + 400_000);

    let cuerpoRevocacion = "";
    let revokeContentType = "";
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/revoke", async ({ request }) => {
        revokeContentType = request.headers.get("content-type") ?? "";
        cuerpoRevocacion = await request.text();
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
    expect(revokeContentType).toContain("application/x-www-form-urlencoded");
    expect(cuerpoRevocacion).toContain("token=ref-1");
    expect(cuerpoRevocacion).toContain("client_id=client-1");
    expect(logoutRes.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value).toBe("");
    expect(logoutRes.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(0);
    expect(logoutRes.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.value).toBe("");
    expect(logoutRes.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.maxAge).toBe(0);
    expect(logoutRes.cookies.get(NOMBRE_COOKIE_LOGOUT)).toBeUndefined();
    const logoutJson = (await logoutRes.json()) as { ok: boolean; redirectTo: string };
    expect(logoutJson.ok).toBe(true);
    expect(logoutJson.redirectTo).toContain("https://auth.ejemplo.com/logout");
    expect(logoutJson.redirectTo).toContain("client_id=client-1");
    expect(logoutJson.redirectTo).toContain(encodeURIComponent("https://app.ejemplo.com/sesion-cerrada"));

    // Logout en cognito sin cookie de sesión no intenta revocar
    const logoutSinSesion = await logoutPost(
      new NextRequest("https://app.ejemplo.com/api/auth/logout", {
        method: "POST",
        headers: { origin: "https://app.ejemplo.com" },
      }),
    );
    expect(logoutSinSesion.status).toBe(200);
    expect(await logoutSinSesion.json()).toMatchObject({ ok: true });
  });

  it("callbackYRefresh_ManejanErroresYOrigenInvalido", async () => {
    stubCognito();
    const pkce = generarPkce();
    expect(pkce.codeChallenge).not.toBe(pkce.codeVerifier);
    expect(pkce.nonce.length).toBeGreaterThan(10);
    expect(pkce.state.length).toBeGreaterThan(10);

    const pkceToken = cifrarValor(
      { state: "esperado", codeVerifier: "ver", returnTo: "/cotizar" },
      "12345678901234567890123456789012",
    );

    for (const [descUrl, headers] of [
      ["https://app.ejemplo.com/api/auth/callback", {}],
      [
        "https://app.ejemplo.com/api/auth/callback?state=esperado",
        { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceToken}` },
      ],
      [
        "https://app.ejemplo.com/api/auth/callback?code=c",
        { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceToken}` },
      ],
      ["https://app.ejemplo.com/api/auth/callback?code=c&state=esperado", {}],
    ] as const) {
      const resCb = await callbackGet(new NextRequest(descUrl, { headers }));
      expect(resCb.status).toBe(400);
      expect(await resCb.json()).toEqual({
        codigo: "NO_AUTENTICADO",
        mensaje: "La solicitud de inicio de sesión es inválida.",
      });
    }

    const cbCookieManipulada = new NextRequest("https://app.ejemplo.com/api/auth/callback?code=c&state=esperado", {
      headers: { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=corrupta` },
    });
    const resCookieManipulada = await callbackGet(cbCookieManipulada);
    expect(resCookieManipulada.status).toBe(400);
    expect(await resCookieManipulada.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "El estado de autenticación no coincide.",
    });

    const cbStateMalo = new NextRequest("https://app.ejemplo.com/api/auth/callback?code=c&state=otro", {
      headers: { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceToken}` },
    });
    const resStateMalo = await callbackGet(cbStateMalo);
    expect(resStateMalo.status).toBe(400);
    expect(await resStateMalo.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "El estado de autenticación no coincide.",
    });

    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "no-debe-aceptarse-en-400" }, { status: 400 }),
      ),
    );
    const cbFalloToken = new NextRequest("https://app.ejemplo.com/api/auth/callback?code=c&state=esperado", {
      headers: { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceToken}` },
    });
    const resFalloToken = await callbackGet(cbFalloToken);
    expect(resFalloToken.status).toBe(401);
    expect(await resFalloToken.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "No fue posible validar tu sesión con Cognito.",
    });

    // Callback sin refresh_token y sin expires_in usa maxAge por expiración mínima o calculada
    const pkceConEscape = cifrarValor(
      { state: "esperado", codeVerifier: "ver", returnTo: '/cotizar?a=1&b="x"<y>' },
      "12345678901234567890123456789012",
    );
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "acc-corto", expires_in: 10 }, { status: 200 }),
      ),
    );
    const cbCorto = await callbackGet(
      new NextRequest("https://app.ejemplo.com/api/auth/callback?code=c&state=esperado", {
        headers: { cookie: `${NOMBRE_COOKIE_PKCE_SEGURA}=${pkceConEscape}` },
      }),
    );
    expect(cbCorto.status).toBe(200);
    expect(await cbCorto.text()).toContain(
      'content="0;url=/cotizar?a=1&amp;b=%22x%22%3Cy%3E"',
    );
    expect(cbCorto.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(60);

    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "acc-default" }, { status: 200 }),
      ),
    );
    const cbDefault = await callbackGet(cbFalloToken);
    expect(cbDefault.status).toBe(200);
    expect(cbDefault.headers.get("Cache-Control")).toBe("private, no-store");
    const maxAgeDefault = cbDefault.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge ?? 0;
    expect(maxAgeDefault).toBeGreaterThanOrEqual(3590);
    expect(maxAgeDefault).toBeLessThanOrEqual(3600);

    // Token endpoint responde 200 pero sin access_token
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ token_type: "Bearer" }, { status: 200 }),
      ),
    );
    const cbSinAccess = await callbackGet(cbFalloToken);
    expect(cbSinAccess.status).toBe(401);

    const refreshOrigenMalo = new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
      method: "POST",
      headers: { origin: "https://atacante.com" },
    });
    const resRefOrigen = await refreshPost(refreshOrigenMalo);
    expect(resRefOrigen.status).toBe(403);
    expect(await resRefOrigen.json()).toEqual({ codigo: "NO_AUTENTICADO", mensaje: "Origen no permitido." });

    const refreshSinSesion = new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
      method: "POST",
      headers: { origin: "https://app.ejemplo.com" },
    });
    const resSinSes = await refreshPost(refreshSinSesion);
    expect(resSinSes.status).toBe(401);
    expect(await resSinSes.json()).toEqual({ renovada: false });

    // Sesión sin refreshToken no debe invocar /oauth2/token y no marca cookie logout local
    let llamadasSinRefresh = 0;
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () => {
        llamadasSinRefresh += 1;
        return HttpResponse.json({ access_token: "inesperado" }, { status: 200 });
      }),
    );
    const cookieSinRefresh = cifrarValor(
      { accessToken: "acc-sin-ref", expiresAt: Date.now() + 60_000, modo: "cognito" },
      "12345678901234567890123456789012",
    );
    const resSinRefresh = await refreshPost(
      new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookieSinRefresh}`,
        },
      }),
    );
    expect(llamadasSinRefresh).toBe(0);
    expect(resSinRefresh.status).toBe(401);
    expect(await resSinRefresh.json()).toEqual({ renovada: false });
    expect(resSinRefresh.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(0);
    expect(resSinRefresh.cookies.get(NOMBRE_COOKIE_LOGOUT)).toBeUndefined();

    // Refresh falla en Cognito (error 400 incluso con access_token en JSON)
    const cookieConRefresh = cifrarValor(
      { accessToken: "acc", refreshToken: "ref-bad", expiresAt: Date.now() + 60_000, modo: "cognito" },
      "12345678901234567890123456789012",
    );
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "no-valido-por-400" }, { status: 400 }),
      ),
    );
    const resRefFalla = await refreshPost(
      new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookieConRefresh}`,
        },
      }),
    );
    expect(resRefFalla.status).toBe(401);
    expect(await resRefFalla.json()).toEqual({ renovada: false });
    expect(resRefFalla.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(0);
    expect(resRefFalla.cookies.get(NOMBRE_COOKIE_LOGOUT)).toBeUndefined();

    // Refresh 200 sin access_token también invalida y limpia cookies
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ token_type: "Bearer" }, { status: 200 }),
      ),
    );
    const resRefSinAccess = await refreshPost(
      new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookieConRefresh}`,
        },
      }),
    );
    expect(resRefSinAccess.status).toBe(401);
    expect(resRefSinAccess.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(0);

    // Refresh OK sin expires_in usa 3600s por defecto
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "acc-ok-sin-exp" }, { status: 200 }),
      ),
    );
    const resRefSinExp = await refreshPost(
      new NextRequest("https://app.ejemplo.com/api/auth/refresh", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookieConRefresh}`,
        },
      }),
    );
    expect(resRefSinExp.status).toBe(200);
    const sesRef = leerSesion(
      new NextRequest("https://app.ejemplo.com/api/catalogo", {
        headers: {
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${resRefSinExp.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value}`,
        },
      }),
    );
    expect(sesRef?.accessToken).toBe("acc-ok-sin-exp");
    expect(sesRef?.modo).toBe("cognito");
    expect(sesRef?.expiresAt).toBeGreaterThan(Date.now() + 3_500_000);

    // Revoke tolera error de red sin lanzar excepción
    server.use(http.post("https://auth.ejemplo.com/oauth2/revoke", () => HttpResponse.error()));
    await expect(
      revocarTokenCognito(
        {
          modo: "cognito",
          cognitoDomain: "https://auth.ejemplo.com",
          cognitoClientId: "client-1",
          cognitoIssuer: "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x",
          sessionSecret: "12345678901234567890123456789012",
        },
        "ref-1",
      ),
    ).resolves.toBeUndefined();

    const logoutOrigenMalo = new NextRequest("https://app.ejemplo.com/api/auth/logout", {
      method: "POST",
      headers: { origin: "https://atacante.com" },
    });
    const resLogoutMalo = await logoutPost(logoutOrigenMalo);
    expect(resLogoutMalo.status).toBe(403);
    expect(await resLogoutMalo.json()).toEqual({ codigo: "NO_AUTENTICADO", mensaje: "Origen no permitido." });

    const logoutGetCrossSite = new NextRequest("https://app.ejemplo.com/api/auth/logout", {
      method: "GET",
      headers: { "sec-fetch-site": "cross-site" },
    });
    const resLogoutGetCross = await logoutGet(logoutGetCrossSite);
    expect(resLogoutGetCross.status).toBe(403);
    expect(resLogoutGetCross.headers.get("Cache-Control")).toBe("private, no-store");

    let revocadoGet = false;
    server.use(
      http.post("https://auth.ejemplo.com/oauth2/revoke", () => {
        revocadoGet = true;
        return new HttpResponse(null, { status: 200 });
      }),
    );
    const resLogoutGetCognito = await logoutGet(
      new NextRequest("https://app.ejemplo.com/api/auth/logout", {
        method: "GET",
        headers: {
          "sec-fetch-site": "same-origin",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookieConRefresh}`,
        },
      }),
    );
    expect(revocadoGet).toBe(true);
    expect(resLogoutGetCognito.status).toBe(303);
    expect(resLogoutGetCognito.headers.get("Cache-Control")).toBe("private, no-store");
    expect(resLogoutGetCognito.headers.get("location")).toContain("https://auth.ejemplo.com/logout?");
    expect(resLogoutGetCognito.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(0);
  });

  it("modoLocal_LoginRefreshLogoutYSesionCerrada", async () => {
    vi.stubEnv("NODE_ENV", "test");

    const sesionDefault = leerSesion(new NextRequest("http://localhost:3000/api/catalogo"));
    expect(sesionDefault).toMatchObject({ accessToken: "dev-local-token", modo: "local" });
    expect(sesionDefault?.expiresAt).toBeGreaterThan(Date.now() + 3_500_000);

    // Cookie sin accessToken se rechaza incluso en modo local
    const secretoLocal = obtenerConfigAuth().sessionSecret;
    const cookieSinAccess = cifrarValor(
      { expiresAt: Date.now() + 60_000, modo: "local" },
      secretoLocal,
    );
    expect(
      leerSesion(
        new NextRequest("http://localhost:3000/api/catalogo", {
          headers: { cookie: `${NOMBRE_COOKIE_SESION_LOCAL}=${cookieSinAccess}` },
        }),
      ),
    ).toBeNull();

    // Frontera exacta expiresAt === Date.now() es expirada
    vi.useFakeTimers();
    try {
      const ahora = new Date("2026-01-01T00:00:00.000Z");
      vi.setSystemTime(ahora);
      const cookieExacta = cifrarValor(
        { accessToken: "acc-exacta", expiresAt: ahora.getTime(), modo: "local" },
        secretoLocal,
      );
      expect(
        leerSesion(
          new NextRequest("http://localhost:3000/api/catalogo", {
            headers: { cookie: `${NOMBRE_COOKIE_SESION_LOCAL}=${cookieExacta}` },
          }),
        ),
      ).toBeNull();
      const cookieValida = cifrarValor(
        { accessToken: "acc-valida", expiresAt: ahora.getTime() + 1, modo: "local" },
        secretoLocal,
      );
      expect(
        leerSesion(
          new NextRequest("http://localhost:3000/api/catalogo", {
            headers: { cookie: `${NOMBRE_COOKIE_SESION_LOCAL}=${cookieValida}` },
          }),
        )?.accessToken,
      ).toBe("acc-valida");
    } finally {
      vi.useRealTimers();
    }

    const resTmp = NextResponse.json({ ok: true });
    escribirCookieSesion(
      resTmp,
      new NextRequest("http://localhost:3000/api/auth/login"),
      { accessToken: "tok", expiresAt: Date.now() + 120_000, modo: "local" },
      "12345678901234567890123456789012",
    );
    expect(resTmp.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.secure).toBe(false);
    expect(resTmp.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.maxAge).toBeGreaterThanOrEqual(118);

    const resTmpSinLogout = NextResponse.json({ ok: true });
    borrarCookiesSesion(resTmpSinLogout, new NextRequest("http://localhost:3000/"), false);
    expect(resTmpSinLogout.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.secure).toBe(true);
    expect(resTmpSinLogout.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(0);
    expect(resTmpSinLogout.cookies.get(NOMBRE_COOKIE_LOGOUT)).toBeUndefined();

    const loginRes = await loginGet(new NextRequest("http://localhost:3000/api/auth/login?returnTo=/cotizar"));
    expect(loginRes.status).toBe(307);
    expect(loginRes.headers.get("location")).toBe("http://localhost:3000/cotizar");
    expect(loginRes.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.value.length).toBeGreaterThan(10);

    const cbLocal = await callbackGet(new NextRequest("http://localhost:3000/api/auth/callback"));
    expect(cbLocal.status).toBe(307);
    expect(cbLocal.headers.get("location")).toBe("http://localhost:3000/cotizaciones");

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
    expect(outLocal.cookies.get(NOMBRE_COOKIE_LOGOUT)?.maxAge).toBe(3600);
    expect(outLocal.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.value).toBe("");
    expect(outLocal.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.maxAge).toBe(0);
    expect(outLocal.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value).toBe("");
    expect(outLocal.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.maxAge).toBe(0);

    const reqConLogout = new NextRequest("http://localhost:3000/api/catalogo", {
      headers: { cookie: `${NOMBRE_COOKIE_LOGOUT}=1` },
    });
    expect(leerSesion(reqConLogout)).toBeNull();

    const outGetLocal = await logoutGet(
      new NextRequest("http://localhost:3000/api/auth/logout", { method: "GET" }),
    );
    expect(outGetLocal.status).toBe(303);
    expect(outGetLocal.headers.get("Cache-Control")).toBe("private, no-store");
    expect(outGetLocal.headers.get("location")).toBe("http://localhost:3000/sesion-cerrada");
    expect(outGetLocal.cookies.get(NOMBRE_COOKIE_LOGOUT)?.value).toBe("1");

    render(SesionCerradaPage());
    expect(screen.getByAltText("Corte Limpio").getAttribute("src")).toContain("logo-corte-limpio.png");
    expect(screen.getByRole("heading", { name: "Sesión cerrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute(
      "href",
      "/api/auth/login?returnTo=/cotizaciones",
    );
  });
});
