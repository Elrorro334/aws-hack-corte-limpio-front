import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { construirUrlLogoutCognito, revocarTokenCognito } from "@/server/auth/cognito";
import { borrarCookiesSesion, leerSesion, obtenerUrlBase } from "@/server/auth/sesion";
import { validarOrigenMutacion } from "@/server/seguridad/origen";

const HEADERS_SIN_CACHE = { "Cache-Control": "private, no-store" };

async function ejecutarCierreSesion(request: NextRequest) {
  const authConfig = obtenerConfigAuth();
  const sesion = leerSesion(request, { permitirExpirada: true });
  const baseUrl = obtenerUrlBase(request, authConfig.appBaseUrl);

  if (authConfig.modo === "cognito" && sesion?.refreshToken) {
    await revocarTokenCognito(authConfig, sesion.refreshToken);
  }

  const redirectTo =
    authConfig.modo === "cognito"
      ? construirUrlLogoutCognito(authConfig, `${baseUrl}/sesion-cerrada`)
      : "/sesion-cerrada";

  return { authConfig, baseUrl, redirectTo };
}

export async function GET(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "Origen no permitido." },
      { status: 403, headers: HEADERS_SIN_CACHE },
    );
  }

  const { authConfig, baseUrl, redirectTo } = await ejecutarCierreSesion(request);
  const destino = redirectTo.startsWith("http") ? redirectTo : new URL(redirectTo, baseUrl);
  const res = NextResponse.redirect(destino, { status: 303, headers: HEADERS_SIN_CACHE });
  borrarCookiesSesion(res, request, authConfig.modo === "local");
  return res;
}

export async function POST(request: NextRequest) {
  const authConfig = obtenerConfigAuth();
  if (!validarOrigenMutacion(request, authConfig.appBaseUrl)) {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "Origen no permitido." },
      { status: 403, headers: HEADERS_SIN_CACHE },
    );
  }

  const { redirectTo } = await ejecutarCierreSesion(request);
  const res = NextResponse.json({ ok: true, redirectTo }, { headers: HEADERS_SIN_CACHE });
  borrarCookiesSesion(res, request, authConfig.modo === "local");
  return res;
}
