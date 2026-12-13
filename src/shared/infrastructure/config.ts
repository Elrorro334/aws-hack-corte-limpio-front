import { z } from "zod";

const esquemaUrl = z.url("Debe ser una URL válida con http:// o https://");

export type ConfigBackend = {
  apiBaseUrl: string;
};

export type ConfigAuth =
  | {
      modo: "cognito";
      cognitoDomain: string;
      cognitoClientId: string;
      cognitoIssuer: string;
      sessionSecret: string;
      appBaseUrl?: string;
    }
  | {
      modo: "local";
      sessionSecret: string;
      appBaseUrl?: string;
    };

export type EntornoConfig = Record<string, string | undefined>;

function leerNoVacio(env: EntornoConfig, clave: string): string | undefined {
  const valor = env[clave]?.trim();
  return valor && valor.length > 0 ? valor : undefined;
}

function quitarBarrasFinales(valor: string): string {
  let fin = valor.length;
  while (fin > 0 && valor.codePointAt(fin - 1) === 47) {
    fin -= 1;
  }
  return valor.slice(0, fin);
}

export function obtenerConfigBackend(env: EntornoConfig = process.env): ConfigBackend {
  const raw = leerNoVacio(env, "API_BASE_URL");
  if (!raw) {
    throw new Error("Falta la variable de entorno del servidor API_BASE_URL.");
  }

  const parsed = esquemaUrl.safeParse(raw);
  if (!parsed.success) {
    throw new Error("La variable API_BASE_URL no es una URL válida.");
  }

  return {
    apiBaseUrl: quitarBarrasFinales(parsed.data),
  };
}

function obtenerSecretoEfimeroDev(): string {
  const globalStore = globalThis as { __clDevSessionKey?: string };
  if (!globalStore.__clDevSessionKey) {
    const bytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(bytes);
    globalStore.__clDevSessionKey = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return globalStore.__clDevSessionKey;
}

export function obtenerConfigAuth(env: EntornoConfig = process.env): ConfigAuth {
  const cognitoDomain = leerNoVacio(env, "COGNITO_DOMAIN");
  const cognitoClientId = leerNoVacio(env, "COGNITO_CLIENT_ID");
  const cognitoIssuer = leerNoVacio(env, "COGNITO_ISSUER");
  const sessionSecret = leerNoVacio(env, "AUTH_SESSION_SECRET");
  const appBaseUrl = leerNoVacio(env, "APP_BASE_URL");

  if (appBaseUrl && !esquemaUrl.safeParse(appBaseUrl).success) {
    throw new Error("La variable APP_BASE_URL no es una URL válida.");
  }

  const algunoCognito = Boolean(cognitoDomain || cognitoClientId || cognitoIssuer);
  const todosCognito = Boolean(cognitoDomain && cognitoClientId && cognitoIssuer);

  if (algunoCognito && !todosCognito) {
    throw new Error(
      "Configuración incompleta de Cognito: define COGNITO_DOMAIN, COGNITO_CLIENT_ID y COGNITO_ISSUER.",
    );
  }

  if (todosCognito) {
    if (!esquemaUrl.safeParse(cognitoDomain).success || !esquemaUrl.safeParse(cognitoIssuer).success) {
      throw new Error("COGNITO_DOMAIN y COGNITO_ISSUER deben ser URLs válidas.");
    }
    if (!sessionSecret || sessionSecret.length < 32) {
      throw new Error("AUTH_SESSION_SECRET debe tener al menos 32 caracteres cuando Cognito está activo.");
    }

    return {
      modo: "cognito",
      cognitoDomain: quitarBarrasFinales(cognitoDomain!),
      cognitoClientId: cognitoClientId!,
      cognitoIssuer: quitarBarrasFinales(cognitoIssuer!),
      sessionSecret,
      appBaseUrl: appBaseUrl ? quitarBarrasFinales(appBaseUrl) : undefined,
    };
  }

  if (env.NODE_ENV === "production") {
    throw new Error(
      "En producción es obligatorio configurar COGNITO_DOMAIN, COGNITO_CLIENT_ID, COGNITO_ISSUER y AUTH_SESSION_SECRET.",
    );
  }

  return {
    modo: "local",
    sessionSecret: sessionSecret ?? obtenerSecretoEfimeroDev(),
    appBaseUrl: appBaseUrl ? quitarBarrasFinales(appBaseUrl) : undefined,
  };
}
