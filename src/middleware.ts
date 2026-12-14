import { NextResponse, type NextRequest } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import {
  NOMBRE_COOKIE_LOGOUT,
  NOMBRE_COOKIE_SESION_LOCAL,
  NOMBRE_COOKIE_SESION_SEGURA,
  esRutaPrivada,
} from "./server/seguridad/cookiesConstantes";
import {
  aplicarEncabezadosSeguridad,
  construirCsp,
  esRutaPublicaCotizacion,
  generarNonce,
} from "./server/seguridad/encabezados";

export function middleware(request: NextRequest) {
  const nonce = generarNonce();
  const { pathname, search } = request.nextUrl;

  if (esRutaPrivada(pathname)) {
    const authConfig = obtenerConfigAuth();
    const tieneCookieSesion = Boolean(
      request.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value ||
        request.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.value,
    );
    const sesionCerradaLocal = request.cookies.get(NOMBRE_COOKIE_LOGOUT)?.value === "1";

    const requiereLogin =
      authConfig.modo === "cognito" ? !tieneCookieSesion : sesionCerradaLocal;

    if (requiereLogin) {
      const destino = `${pathname}${search}`;
      const loginUrl = new URL("/api/auth/login", request.url);
      loginUrl.searchParams.set("returnTo", destino);
      const redir = NextResponse.redirect(loginUrl);
      aplicarEncabezadosSeguridad(redir.headers, nonce);
      return redir;
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", construirCsp(nonce));

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  aplicarEncabezadosSeguridad(response.headers, nonce, undefined, {
    esPublicaCotizacion: esRutaPublicaCotizacion(pathname),
    pathname,
  });
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
