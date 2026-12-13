import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import {
  NOMBRE_COOKIE_LOGOUT,
  NOMBRE_COOKIE_SESION_LOCAL,
  NOMBRE_COOKIE_SESION_SEGURA,
} from "../seguridad/cookiesConstantes";
import {
  cifrarValor,
  descifrarValor,
  esPeticionHttps,
  nombreCookieSesion,
  opcionesCookie,
} from "./cookies";

export interface SesionUsuario {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  modo: "cognito" | "local";
}

export const DURACION_REFRESH_SEGUNDOS = 7 * 24 * 60 * 60;

export function leerSesion(
  request: NextRequest,
  opciones: { permitirExpirada?: boolean } = {},
): SesionUsuario | null {
  const authConfig = obtenerConfigAuth();
  const cookieRaw =
    request.cookies.get(NOMBRE_COOKIE_SESION_SEGURA)?.value ??
    request.cookies.get(NOMBRE_COOKIE_SESION_LOCAL)?.value;

  if (cookieRaw) {
    const sesion = descifrarValor<SesionUsuario>(cookieRaw, authConfig.sessionSecret);
    if (
      sesion &&
      sesion.accessToken &&
      (opciones.permitirExpirada || sesion.expiresAt > Date.now())
    ) {
      return sesion;
    }
    return null;
  }

  if (authConfig.modo === "local") {
    if (request.cookies.get(NOMBRE_COOKIE_LOGOUT)?.value === "1") {
      return null;
    }
    return {
      accessToken: "dev-local-token",
      expiresAt: Date.now() + 3_600_000,
      modo: "local",
    };
  }

  return null;
}

export function escribirCookieSesion(
  response: NextResponse,
  request: NextRequest,
  sesion: SesionUsuario,
  secret: string,
): void {
  const https = esPeticionHttps(request);
  const maxAge =
    sesion.modo === "cognito" && sesion.refreshToken
      ? DURACION_REFRESH_SEGUNDOS
      : Math.max(60, Math.floor((sesion.expiresAt - Date.now()) / 1000));
  response.cookies.set(
    nombreCookieSesion(https),
    cifrarValor(sesion, secret),
    opcionesCookie(https, maxAge),
  );
  response.cookies.delete(NOMBRE_COOKIE_LOGOUT);
}

export function borrarCookiesSesion(
  response: NextResponse,
  request: NextRequest,
  modoLocal: boolean,
): void {
  const https = esPeticionHttps(request);
  response.cookies.set(NOMBRE_COOKIE_SESION_SEGURA, "", opcionesCookie(true, 0));
  response.cookies.set(NOMBRE_COOKIE_SESION_LOCAL, "", opcionesCookie(https, 0));
  if (modoLocal) {
    response.cookies.set(NOMBRE_COOKIE_LOGOUT, "1", opcionesCookie(https, 3600));
  }
}

export function obtenerUrlBase(request: NextRequest, appBaseUrl?: string): string {
  if (appBaseUrl) {
    return appBaseUrl;
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? (esPeticionHttps(request) ? "https" : "http");
  if (host) {
    return `${proto}://${host}`;
  }
  return request.nextUrl.origin;
}
