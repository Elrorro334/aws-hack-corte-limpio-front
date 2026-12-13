import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { intercambiarCodigoCognito, sanitizarReturnTo } from "@/server/auth/cognito";
import {
  descifrarValor,
  esPeticionHttps,
  nombreCookiePkce,
  opcionesCookie,
} from "@/server/auth/cookies";
import { escribirCookieSesion, obtenerUrlBase } from "@/server/auth/sesion";
import {
  NOMBRE_COOKIE_PKCE_LOCAL,
  NOMBRE_COOKIE_PKCE_SEGURA,
} from "@/server/seguridad/cookiesConstantes";

interface EstadoPkce {
  state: string;
  codeVerifier: string;
  returnTo: string;
}

export async function GET(request: NextRequest) {
  const authConfig = obtenerConfigAuth();
  const baseUrl = obtenerUrlBase(request, authConfig.appBaseUrl);

  if (authConfig.modo !== "cognito") {
    return NextResponse.redirect(new URL("/cotizar", baseUrl));
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookiePkce =
    request.cookies.get(NOMBRE_COOKIE_PKCE_SEGURA)?.value ??
    request.cookies.get(NOMBRE_COOKIE_PKCE_LOCAL)?.value;

  if (!code || !state || !cookiePkce) {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "La solicitud de inicio de sesión es inválida." },
      { status: 400 },
    );
  }

  const guardado = descifrarValor<EstadoPkce>(cookiePkce, authConfig.sessionSecret);
  if (!guardado || guardado.state !== state) {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "El estado de autenticación no coincide." },
      { status: 400 },
    );
  }

  const tokens = await intercambiarCodigoCognito(
    authConfig,
    code,
    `${baseUrl}/api/auth/callback`,
    guardado.codeVerifier,
  );

  if (!tokens) {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "No fue posible validar tu sesión con Cognito." },
      { status: 401 },
    );
  }

  const destino = sanitizarReturnTo(guardado.returnTo);
  const res = NextResponse.redirect(new URL(destino, baseUrl));
  const https = esPeticionHttps(request);
  res.cookies.set(nombreCookiePkce(https), "", opcionesCookie(https, 0));

  escribirCookieSesion(
    res,
    request,
    {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: Date.now() + tokens.expiresIn * 1000,
      modo: "cognito",
    },
    authConfig.sessionSecret,
  );
  return res;
}
