import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { renovarTokensCognito } from "@/server/auth/cognito";
import {
  borrarCookiesSesion,
  escribirCookieSesion,
  leerSesion,
} from "@/server/auth/sesion";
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
  if (!sesion) {
    return NextResponse.json({ renovada: false }, { status: 401 });
  }

  if (authConfig.modo === "local") {
    return NextResponse.json({ renovada: true });
  }

  if (!sesion.refreshToken) {
    const res = NextResponse.json({ renovada: false }, { status: 401 });
    borrarCookiesSesion(res, request, false);
    return res;
  }

  const nuevos = await renovarTokensCognito(authConfig, sesion.refreshToken);
  if (!nuevos) {
    const res = NextResponse.json({ renovada: false }, { status: 401 });
    borrarCookiesSesion(res, request, false);
    return res;
  }

  const res = NextResponse.json({ renovada: true });
  escribirCookieSesion(
    res,
    request,
    {
      accessToken: nuevos.accessToken,
      refreshToken: nuevos.refreshToken,
      expiresAt: Date.now() + nuevos.expiresIn * 1000,
      modo: "cognito",
    },
    authConfig.sessionSecret,
  );
  return res;
}
