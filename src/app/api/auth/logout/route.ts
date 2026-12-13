import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { construirUrlLogoutCognito, revocarTokenCognito } from "@/server/auth/cognito";
import { borrarCookiesSesion, leerSesion, obtenerUrlBase } from "@/server/auth/sesion";
import { validarOrigenMutacion } from "@/server/seguridad/origen";

export async function POST(request: NextRequest) {
  const authConfig = obtenerConfigAuth();
  if (!validarOrigenMutacion(request, authConfig.appBaseUrl)) {
    return NextResponse.json(
      { codigo: "NO_AUTENTICADO", mensaje: "Origen no permitido." },
      { status: 403 },
    );
  }

  const sesion = leerSesion(request, { permitirExpirada: true });
  const baseUrl = obtenerUrlBase(request, authConfig.appBaseUrl);

  if (authConfig.modo === "cognito" && sesion?.refreshToken) {
    await revocarTokenCognito(authConfig, sesion.refreshToken);
  }

  const redirectTo =
    authConfig.modo === "cognito"
      ? construirUrlLogoutCognito(authConfig, `${baseUrl}/sesion-cerrada`)
      : "/sesion-cerrada";

  const res = NextResponse.json({ ok: true, redirectTo });
  borrarCookiesSesion(res, request, authConfig.modo === "local");
  return res;
}
