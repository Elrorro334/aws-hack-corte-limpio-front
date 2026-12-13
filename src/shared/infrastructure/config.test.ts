import { describe, expect, it } from "vitest";
import { obtenerConfigAuth, obtenerConfigBackend } from "./config";

describe("configuración de servidor", () => {
  it("obtenerConfigBackend_ConUrlValida_QuitaBarraFinal", () => {
    const cfg = obtenerConfigBackend({ API_BASE_URL: "  https://api.ejemplo.com/v1///  " });
    expect(cfg.apiBaseUrl).toBe("https://api.ejemplo.com/v1");
  });

  it("obtenerConfigBackend_SinVariableOInvalida_LanzaErrorClaro", () => {
    expect(() => obtenerConfigBackend({})).toThrow(/API_BASE_URL/);
    expect(() => obtenerConfigBackend({ API_BASE_URL: "   " })).toThrow(/Falta/);
    expect(() => obtenerConfigBackend({ API_BASE_URL: "no-es-url" })).toThrow(/URL válida/);
  });

  it("obtenerConfigAuth_EnDesarrolloSinCognito_UsaModoLocal", () => {
    const cfg1 = obtenerConfigAuth({ NODE_ENV: "development" });
    const cfg2 = obtenerConfigAuth({ NODE_ENV: "development" });
    expect(cfg1.modo).toBe("local");
    expect(cfg1.sessionSecret).toMatch(/^[0-9a-f]{64}$/);
    expect(cfg2.sessionSecret).toBe(cfg1.sessionSecret);
  });

  it("obtenerConfigAuth_EnProduccionSinCognito_FallaCerrado", () => {
    expect(() => obtenerConfigAuth({ NODE_ENV: "production" })).toThrow(/producción/);
  });

  it("obtenerConfigAuth_ConCognitoCompleto_RetornaModoCognito", () => {
    const cfg = obtenerConfigAuth({
      NODE_ENV: "production",
      COGNITO_DOMAIN: "https://auth.ejemplo.com/",
      COGNITO_CLIENT_ID: "cliente-123",
      COGNITO_ISSUER: "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_abc/",
      AUTH_SESSION_SECRET: "12345678901234567890123456789012",
      APP_BASE_URL: "https://app.ejemplo.com/",
    });

    expect(cfg).toEqual({
      modo: "cognito",
      cognitoDomain: "https://auth.ejemplo.com",
      cognitoClientId: "cliente-123",
      cognitoIssuer: "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_abc",
      sessionSecret: "12345678901234567890123456789012",
      appBaseUrl: "https://app.ejemplo.com",
    });
  });

  it("obtenerConfigAuth_ConVariablesInvalidasOIncompletas_Falla", () => {
    expect(() =>
      obtenerConfigAuth({ NODE_ENV: "development", APP_BASE_URL: "invalida" }),
    ).toThrow(/APP_BASE_URL/);

    expect(() =>
      obtenerConfigAuth({ NODE_ENV: "development", COGNITO_DOMAIN: "https://auth.ejemplo.com" }),
    ).toThrow(/incompleta/);
    expect(() =>
      obtenerConfigAuth({ NODE_ENV: "development", COGNITO_CLIENT_ID: "cli" }),
    ).toThrow(/incompleta/);
    expect(() =>
      obtenerConfigAuth({ NODE_ENV: "development", COGNITO_ISSUER: "https://issuer.ejemplo.com" }),
    ).toThrow(/incompleta/);
    expect(() =>
      obtenerConfigAuth({
        NODE_ENV: "development",
        COGNITO_DOMAIN: "https://auth.ejemplo.com",
        COGNITO_CLIENT_ID: "cli",
      }),
    ).toThrow(/incompleta/);

    expect(() =>
      obtenerConfigAuth({
        NODE_ENV: "development",
        COGNITO_DOMAIN: "mal",
        COGNITO_CLIENT_ID: "id",
        COGNITO_ISSUER: "https://issuer.ejemplo.com",
        AUTH_SESSION_SECRET: "12345678901234567890123456789012",
      }),
    ).toThrow(/URLs válidas/);

    expect(() =>
      obtenerConfigAuth({
        NODE_ENV: "development",
        COGNITO_DOMAIN: "https://auth.ejemplo.com",
        COGNITO_CLIENT_ID: "id",
        COGNITO_ISSUER: "https://issuer.ejemplo.com",
        AUTH_SESSION_SECRET: "corta",
      }),
    ).toThrow(/32 caracteres/);
  });
});
