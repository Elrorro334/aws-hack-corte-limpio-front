import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import {
  NOMBRE_COOKIE_PKCE_LOCAL,
  NOMBRE_COOKIE_PKCE_SEGURA,
  NOMBRE_COOKIE_SESION_LOCAL,
  NOMBRE_COOKIE_SESION_SEGURA,
} from "../seguridad/cookiesConstantes";

function derivarClave(secreto: string): Buffer {
  return createHash("sha256").update(secreto, "utf8").digest();
}

export function cifrarValor(valor: unknown, secreto: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derivarClave(secreto), iv);
  const plano = Buffer.from(JSON.stringify(valor), "utf8");
  const cifrado = Buffer.concat([cipher.update(plano), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${cifrado.toString("base64url")}`;
}

export function descifrarValor<T>(token: string, secreto: string): T | null {
  try {
    const partes = token.split(".");
    if (partes.length !== 3) {
      return null;
    }

    const [ivB64, tagB64, datosB64] = partes;
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const datos = Buffer.from(datosB64, "base64url");
    if (iv.length !== 12 || tag.length !== 16) {
      return null;
    }

    const decipher = createDecipheriv("aes-256-gcm", derivarClave(secreto), iv);
    decipher.setAuthTag(tag);
    const plano = Buffer.concat([decipher.update(datos), decipher.final()]).toString("utf8");
    return JSON.parse(plano) as T;
  } catch {
    return null;
  }
}

export function esPeticionHttps(request: Pick<NextRequest, "url" | "headers">): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) {
    return proto.split(",")[0].trim().toLowerCase() === "https";
  }
  return request.url.startsWith("https://");
}

export function nombreCookieSesion(https: boolean): string {
  return https ? NOMBRE_COOKIE_SESION_SEGURA : NOMBRE_COOKIE_SESION_LOCAL;
}

export function nombreCookiePkce(https: boolean): string {
  return https ? NOMBRE_COOKIE_PKCE_SEGURA : NOMBRE_COOKIE_PKCE_LOCAL;
}

export function opcionesCookie(
  https: boolean,
  maxAgeSegundos: number,
  sameSite: "strict" | "lax" = "strict",
) {
  return {
    httpOnly: true,
    secure: https,
    sameSite,
    path: "/",
    maxAge: maxAgeSegundos,
  };
}
