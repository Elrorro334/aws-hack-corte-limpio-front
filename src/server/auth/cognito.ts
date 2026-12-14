import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { ConfigAuth } from "@/shared/infrastructure/config";

export interface DatosPkce {
  state: string;
  nonce: string;
  codeVerifier: string;
  codeChallenge: string;
}

export interface TokensCognito {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

type ConfigCognito = Extract<ConfigAuth, { modo: "cognito" }>;

export function generarPkce(): DatosPkce {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier, "ascii").digest("base64url");
  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  return { state, nonce, codeVerifier, codeChallenge };
}

const ORIGEN_INTERNO = "https://interno.invalid";

function tieneCaracterInvalido(valor: string): boolean {
  for (const caracter of valor) {
    const codigo = caracter.charCodeAt(0);
    if (codigo <= 0x1f || codigo === 0x7f || codigo === 0x5c) {
      return true;
    }
  }
  return false;
}

const RUTA_INICIO_POR_DEFECTO = "/cotizaciones";

export function sanitizarReturnTo(valor: string | null | undefined): string {
  if (!valor || tieneCaracterInvalido(valor)) {
    return RUTA_INICIO_POR_DEFECTO;
  }
  const limpio = valor.trim();
  if (!limpio.startsWith("/") || limpio.startsWith("//")) {
    return RUTA_INICIO_POR_DEFECTO;
  }
  const url = new URL(limpio, ORIGEN_INTERNO);
  if (url.origin !== ORIGEN_INTERNO) {
    return RUTA_INICIO_POR_DEFECTO;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function construirUrlAuthorize(
  config: ConfigCognito,
  redirectUri: string,
  pkce: DatosPkce,
  reautenticar = false,
): string {
  const params = new URLSearchParams({
    client_id: config.cognitoClientId,
    response_type: "code",
    scope: "openid email profile aws.cognito.signin.user.admin",
    redirect_uri: redirectUri,
    state: pkce.state,
    nonce: pkce.nonce,
    code_challenge_method: "S256",
    code_challenge: pkce.codeChallenge,
    lang: "es",
  });
  if (reautenticar) {
    params.set("prompt", "login");
  }

  return `${config.cognitoDomain}/oauth2/authorize?${params.toString()}`;
}

export async function intercambiarCodigoCognito(
  config: ConfigCognito,
  code: string,
  redirectUri: string,
  codeVerifier: string,
): Promise<TokensCognito | null> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: config.cognitoClientId,
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });

  const respuesta = await fetch(`${config.cognitoDomain}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!respuesta.ok) {
    return null;
  }

  const json = (await respuesta.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!json.access_token) {
    return null;
  }

  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresIn: typeof json.expires_in === "number" ? json.expires_in : 3600,
  };
}

export async function renovarTokensCognito(
  config: ConfigCognito,
  refreshToken: string,
): Promise<TokensCognito | null> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: config.cognitoClientId,
    refresh_token: refreshToken,
  });

  const respuesta = await fetch(`${config.cognitoDomain}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!respuesta.ok) {
    return null;
  }

  const json = (await respuesta.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!json.access_token) {
    return null;
  }

  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? refreshToken,
    expiresIn: typeof json.expires_in === "number" ? json.expires_in : 3600,
  };
}

export async function revocarTokenCognito(
  config: ConfigCognito,
  refreshToken: string,
): Promise<void> {
  const body = new URLSearchParams({
    client_id: config.cognitoClientId,
    token: refreshToken,
  });

  await fetch(`${config.cognitoDomain}/oauth2/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  }).catch(() => undefined);
}

export function construirUrlLogoutCognito(config: ConfigCognito, logoutUri: string): string {
  const params = new URLSearchParams({
    client_id: config.cognitoClientId,
    logout_uri: logoutUri,
  });
  return `${config.cognitoDomain}/logout?${params.toString()}`;
}
