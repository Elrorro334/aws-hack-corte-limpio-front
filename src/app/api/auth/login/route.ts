import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import {
  construirUrlAuthorize,
  generarPkce,
  sanitizarReturnTo,
} from "@/server/auth/cognito";
import {
  cifrarValor,
  esPeticionHttps,
  nombreCookiePkce,
  opcionesCookie,
} from "@/server/auth/cookies";
import { escribirCookieSesion, obtenerUrlBase } from "@/server/auth/sesion";

export function GET(request: NextRequest) {
  const authConfig = obtenerConfigAuth();
  const returnTo = sanitizarReturnTo(request.nextUrl.searchParams.get("returnTo"));
  const baseUrl = obtenerUrlBase(request, authConfig.appBaseUrl);

  if (authConfig.modo === "local") {
    const res = NextResponse.redirect(new URL(returnTo, baseUrl));
    escribirCookieSesion(
      res,
      request,
      {
        accessToken: "dev-local-token",
        expiresAt: Date.now() + 3_600_000,
        modo: "local",
      },
      authConfig.sessionSecret,
    );
    return res;
  }

  const pkce = generarPkce();
  const redirectUri = `${baseUrl}/api/auth/callback`;
  const reautenticar = request.nextUrl.searchParams.get("reautenticar") === "1";
  const authorizeUrl = construirUrlAuthorize(authConfig, redirectUri, pkce, reautenticar);
  const https = esPeticionHttps(request);

  const res = NextResponse.redirect(authorizeUrl);
  res.headers.set("Cache-Control", "private, no-store");
  res.cookies.set(
    nombreCookiePkce(https),
    cifrarValor(
      { state: pkce.state, codeVerifier: pkce.codeVerifier, returnTo },
      authConfig.sessionSecret,
    ),
    opcionesCookie(https, 600, "lax"),
  );
  return res;
}
