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
    apiBaseUrl: parsed.data.replace(/\/+$/, ""),
  };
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
      cognitoDomain: cognitoDomain!.replace(/\/+$/, ""),
      cognitoClientId: cognitoClientId!,
      cognitoIssuer: cognitoIssuer!.replace(/\/+$/, ""),
      sessionSecret,
      appBaseUrl: appBaseUrl?.replace(/\/+$/, ""),
    };
  }

  if (env.NODE_ENV === "production") {
    throw new Error(
      "En producción es obligatorio configurar COGNITO_DOMAIN, COGNITO_CLIENT_ID, COGNITO_ISSUER y AUTH_SESSION_SECRET.",
    );
  }

  return {
    modo: "local",
    sessionSecret: sessionSecret ?? "dev-corte-limpio-session-secret-no-usar-en-produccion",
    appBaseUrl: appBaseUrl?.replace(/\/+$/, ""),
  };
}
