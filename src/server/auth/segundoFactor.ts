import "server-only";
import type { ConfigAuth } from "@/shared/infrastructure/config";

type ConfigCognito = Extract<ConfigAuth, { modo: "cognito" }>;

export const VENTANA_REAUTENTICACION_SEGUNDOS = 300;
const TIEMPO_MAXIMO_MS = 10_000;

export type FalloCognito = "reautenticar" | "codigo" | "limite" | "error";
export type ResultadoCognito<T> = { ok: true; datos: T } | { ok: false; fallo: FalloCognito };

const FALLOS: ReadonlyMap<string, FalloCognito> = new Map([
  ["NotAuthorizedException", "reautenticar"],
  ["CodeMismatchException", "codigo"],
  ["EnableSoftwareTokenMFAException", "codigo"],
  ["LimitExceededException", "limite"],
  ["TooManyRequestsException", "limite"],
]);

export function autenticacionReciente(accessToken: string, ahora = Date.now()): boolean {
  try {
    const cuerpo = Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString("utf8");
    const { auth_time: momento } = JSON.parse(cuerpo) as { auth_time?: unknown };
    return typeof momento === "number" && ahora / 1000 - momento <= VENTANA_REAUTENTICACION_SEGUNDOS;
  } catch {
    return false;
  }
}

async function llamarCognito<T>(
  config: ConfigCognito,
  operacion: string,
  cuerpo: Record<string, unknown>,
): Promise<ResultadoCognito<T>> {
  try {
    const respuesta = await fetch(`${new URL(config.cognitoIssuer).origin}/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": `AWSCognitoIdentityProviderService.${operacion}`,
      },
      body: JSON.stringify(cuerpo),
      cache: "no-store",
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    });
    const datos = (await respuesta.json()) as T & { __type?: string };
    if (respuesta.ok) {
      return { ok: true, datos };
    }
    const tipo = datos.__type?.split("#").pop() ?? "";
    return { ok: false, fallo: FALLOS.get(tipo) ?? "error" };
  } catch {
    return { ok: false, fallo: "error" };
  }
}

export async function obtenerSegundoFactor(
  config: ConfigCognito,
  accessToken: string,
): Promise<ResultadoCognito<{ activo: boolean; correo: string }>> {
  const res = await llamarCognito<{
    UserMFASettingList?: string[];
    UserAttributes?: { Name: string; Value: string }[];
  }>(config, "GetUser", { AccessToken: accessToken });
  if (!res.ok) {
    return res;
  }
  return {
    ok: true,
    datos: {
      activo: res.datos.UserMFASettingList?.includes("SOFTWARE_TOKEN_MFA") ?? false,
      correo: res.datos.UserAttributes?.find((a) => a.Name === "email")?.Value ?? "",
    },
  };
}

export async function iniciarSegundoFactor(
  config: ConfigCognito,
  accessToken: string,
): Promise<ResultadoCognito<{ secreto: string }>> {
  const res = await llamarCognito<{ SecretCode?: string }>(config, "AssociateSoftwareToken", {
    AccessToken: accessToken,
  });
  if (!res.ok) {
    return res;
  }
  return res.datos.SecretCode
    ? { ok: true, datos: { secreto: res.datos.SecretCode } }
    : { ok: false, fallo: "error" };
}

function preferirSegundoFactor(config: ConfigCognito, accessToken: string, activo: boolean) {
  return llamarCognito<object>(config, "SetUserMFAPreference", {
    AccessToken: accessToken,
    SoftwareTokenMfaSettings: { Enabled: activo, PreferredMfa: activo },
  });
}

export async function confirmarSegundoFactor(
  config: ConfigCognito,
  accessToken: string,
  codigo: string,
): Promise<ResultadoCognito<object>> {
  const verificado = await llamarCognito<{ Status?: string }>(config, "VerifySoftwareToken", {
    AccessToken: accessToken,
    UserCode: codigo,
  });
  if (!verificado.ok) {
    return verificado;
  }
  if (verificado.datos.Status !== "SUCCESS") {
    return { ok: false, fallo: "codigo" };
  }
  return preferirSegundoFactor(config, accessToken, true);
}

export function desactivarSegundoFactor(
  config: ConfigCognito,
  accessToken: string,
): Promise<ResultadoCognito<object>> {
  return preferirSegundoFactor(config, accessToken, false);
}
