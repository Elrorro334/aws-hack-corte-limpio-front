// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { autenticacionReciente } from "@/server/auth/segundoFactor";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { DELETE, GET, POST, PUT } from "./route";

const SECRETO = "12345678901234567890123456789012";
const ORIGEN = "https://app.ejemplo.com";
const COGNITO = "https://cognito-idp.us-east-2.amazonaws.com/";

const server = setupServer();
const llamadas: { operacion: string; cuerpo: Record<string, unknown> }[] = [];

function token(segundosDesdeLogin = 10) {
  const cuerpo = Buffer.from(
    JSON.stringify({ auth_time: Math.floor(Date.now() / 1000) - segundosDesdeLogin }),
  ).toString("base64url");
  return `a.${cuerpo}.c`;
}

function peticion(
  metodo: string,
  opciones: { accessToken?: string; cuerpo?: string; origen?: string | null; sesion?: boolean } = {},
) {
  const { accessToken = token(), cuerpo, origen = ORIGEN, sesion = true } = opciones;
  const headers = new Headers();
  if (origen) headers.set("origin", origen);
  if (sesion) {
    const valor = cifrarValor(
      { accessToken, expiresAt: Date.now() + 60_000, modo: "cognito" },
      SECRETO,
    );
    headers.set("cookie", `${NOMBRE_COOKIE_SESION_SEGURA}=${valor}`);
  }
  return new NextRequest(`${ORIGEN}/api/cuenta/segundo-factor`, {
    method: metodo,
    headers,
    body: cuerpo,
  });
}

function cognito(respuestas: Record<string, { status?: number; datos: object }>) {
  server.use(
    http.post(COGNITO, async ({ request }) => {
      const operacion = request.headers.get("x-amz-target")!.split(".")[1];
      llamadas.push({ operacion, cuerpo: (await request.json()) as Record<string, unknown> });
      const respuesta = respuestas[operacion] ?? { status: 500, datos: {} };
      return HttpResponse.json(respuesta.datos, { status: respuesta.status ?? 200 });
    }),
  );
}

const USUARIO = {
  datos: { UserAttributes: [{ Name: "email", Value: "taller@ejemplo.com" }] },
};
const USUARIO_ACTIVO = { datos: { UserMFASettingList: ["SOFTWARE_TOKEN_MFA"] } };

describe("/api/cuenta/segundo-factor", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterAll(() => server.close());
  beforeEach(() => {
    llamadas.length = 0;
    vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
    vi.stubEnv("COGNITO_CLIENT_ID", "client-1");
    vi.stubEnv("COGNITO_ISSUER", `${COGNITO}us-east-2_x`);
    vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
    vi.stubEnv("APP_BASE_URL", ORIGEN);
  });
  afterEach(() => {
    server.resetHandlers();
    vi.unstubAllEnvs();
  });

  it("consultaElEstadoConElTokenDelPropioUsuario", async () => {
    cognito({ GetUser: USUARIO_ACTIVO });
    const accessToken = token(9_999);

    const res = await GET(peticion("GET", { accessToken }));

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual({ disponible: true, activo: true });
    expect(llamadas).toEqual([{ operacion: "GetUser", cuerpo: { AccessToken: accessToken } }]);
  });

  it("sinSesionResponde401YEnModoLocalNoEstaDisponible", async () => {
    expect((await GET(peticion("GET", { sesion: false }))).status).toBe(401);

    vi.unstubAllEnvs();
    const local = await GET(peticion("GET", { sesion: false }));
    expect(await local.json()).toEqual({ disponible: false, activo: false });
    const cambio = await POST(peticion("POST", { sesion: false }));
    expect(cambio.status).toBe(400);
  });

  it("exigeOrigenPropioEInicioDeSesionRecienteParaCambiar", async () => {
    for (const metodo of [POST, PUT, DELETE]) {
      expect((await metodo(peticion("POST", { origen: null }))).status).toBe(403);
      expect((await metodo(peticion("POST", { origen: "https://otro.com" }))).status).toBe(403);
      expect((await metodo(peticion("POST", { sesion: false }))).status).toBe(401);
      const viejo = await metodo(peticion("POST", { accessToken: token(301) }));
      expect(viejo.status).toBe(403);
      expect(await viejo.json()).toMatchObject({ codigo: "REAUTENTICACION_REQUERIDA" });
    }
    expect(llamadas).toHaveLength(0);
  });

  it("autenticacionRecienteRechazaTokensIlegiblesOSinMomento", () => {
    const sinMomento = `a.${Buffer.from("{}").toString("base64url")}.c`;
    expect(autenticacionReciente("sin-puntos")).toBe(false);
    expect(autenticacionReciente(sinMomento)).toBe(false);
    expect(autenticacionReciente(token(299))).toBe(true);
    expect(autenticacionReciente(token(0), Date.now() + 301_000)).toBe(false);
  });

  it("iniciaElAltaConClaveYEnlaceOtpauth", async () => {
    cognito({ GetUser: USUARIO, AssociateSoftwareToken: { datos: { SecretCode: "ABCD2345" } } });

    const res = await POST(peticion("POST"));

    expect(await res.json()).toEqual({
      secreto: "ABCD2345",
      enlace:
        "otpauth://totp/Corte%20Limpio%3Ataller%40ejemplo.com?secret=ABCD2345&issuer=Corte%20Limpio",
    });
  });

  it("noReemplazaUnSegundoFactorActivo", async () => {
    cognito({ GetUser: USUARIO_ACTIVO });

    const res = await POST(peticion("POST"));

    expect(res.status).toBe(409);
    expect(llamadas.map((l) => l.operacion)).toEqual(["GetUser"]);
  });

  it("traduceLosFallosDeCognitoSinFiltrarDetalles", async () => {
    cognito({ GetUser: { status: 400, datos: { __type: "NotAuthorizedException", message: "secreto" } } });
    const lectura = await GET(peticion("GET"));
    expect(lectura.status).toBe(403);
    expect(JSON.stringify(await lectura.json())).not.toContain("secreto");
    expect((await POST(peticion("POST"))).status).toBe(403);

    cognito({ GetUser: { status: 400, datos: { __type: "x#TooManyRequestsException" } } });
    expect((await GET(peticion("GET"))).status).toBe(429);

    cognito({ GetUser: { status: 500, datos: {} } });
    expect((await GET(peticion("GET"))).status).toBe(502);

    cognito({ GetUser: USUARIO, AssociateSoftwareToken: { status: 400, datos: { __type: "LimitExceededException" } } });
    expect((await POST(peticion("POST"))).status).toBe(429);

    cognito({ GetUser: USUARIO, AssociateSoftwareToken: { datos: {} } });
    expect((await POST(peticion("POST"))).status).toBe(502);

    server.use(http.post(COGNITO, () => HttpResponse.error()));
    expect((await GET(peticion("GET"))).status).toBe(502);
  });

  it("confirmaElCodigoYActivaLaPreferencia", async () => {
    cognito({ VerifySoftwareToken: { datos: { Status: "SUCCESS" } }, SetUserMFAPreference: { datos: {} } });
    const accessToken = token();

    const res = await PUT(peticion("PUT", { accessToken, cuerpo: '{"codigo":"123456"}' }));

    expect(await res.json()).toEqual({ disponible: true, activo: true });
    expect(llamadas).toEqual([
      { operacion: "VerifySoftwareToken", cuerpo: { AccessToken: accessToken, UserCode: "123456" } },
      {
        operacion: "SetUserMFAPreference",
        cuerpo: {
          AccessToken: accessToken,
          SoftwareTokenMfaSettings: { Enabled: true, PreferredMfa: true },
        },
      },
    ]);
  });

  it("noActivaConCodigoIncorrectoNiCuerpoInvalido", async () => {
    for (const cuerpo of ["no-json", '{"codigo":"12345"}', '{"codigo":"abcdef"}', '{"codigo":"123456","x":1}']) {
      expect((await PUT(peticion("PUT", { cuerpo }))).status).toBe(400);
    }
    expect((await PUT(peticion("PUT", { cuerpo: `"${"1".repeat(2000)}"` }))).status).toBe(400);
    expect(llamadas).toHaveLength(0);

    cognito({ VerifySoftwareToken: { datos: { Status: "ERROR" } } });
    const fallido = await PUT(peticion("PUT", { cuerpo: '{"codigo":"123456"}' }));
    expect(await fallido.json()).toMatchObject({ codigo: "CODIGO_INCORRECTO" });

    cognito({ VerifySoftwareToken: { status: 400, datos: { __type: "CodeMismatchException" } } });
    const distinto = await PUT(peticion("PUT", { cuerpo: '{"codigo":"123456"}' }));
    expect(distinto.status).toBe(400);
    expect(llamadas.map((l) => l.operacion)).toEqual(["VerifySoftwareToken", "VerifySoftwareToken"]);
  });

  it("quitaElSegundoFactorYReportaSiFalla", async () => {
    cognito({ SetUserMFAPreference: { datos: {} } });
    const res = await DELETE(peticion("DELETE"));
    expect(await res.json()).toEqual({ disponible: true, activo: false });
    expect(llamadas[0].cuerpo.SoftwareTokenMfaSettings).toEqual({ Enabled: false, PreferredMfa: false });

    cognito({ SetUserMFAPreference: { status: 500, datos: {} } });
    expect((await DELETE(peticion("DELETE"))).status).toBe(502);
  });

  it("explicaCadaRechazoConSuCodigoYMensaje", async () => {
    const sinOrigen = await POST(peticion("POST", { origen: null }));
    expect(await sinOrigen.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "Origen de solicitud no permitido.",
    });

    const corto = await PUT(peticion("PUT", { cuerpo: '{"codigo":"1"}' }));
    expect(await corto.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El código debe tener 6 dígitos.",
    });

    const roto = await PUT(peticion("PUT", { cuerpo: "no-json" }));
    expect(await roto.json()).toMatchObject({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El cuerpo de la solicitud no es JSON válido.",
    });

    cognito({ GetUser: USUARIO_ACTIVO });
    const activo = await POST(peticion("POST"));
    expect(await activo.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "La verificación en dos pasos ya está activa.",
    });

    vi.unstubAllEnvs();
    const local = await POST(peticion("POST", { sesion: false }));
    expect(await local.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "No disponible en modo local.",
    });
  });

  it("consultarNoExigeOrigenYLlamaACognitoConSuFormato", async () => {
    let tipo: string | null = null;
    server.use(
      http.post(COGNITO, ({ request }) => {
        tipo = request.headers.get("content-type");
        return HttpResponse.json({});
      }),
    );

    const res = await GET(peticion("GET", { origen: "https://otro.com" }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ disponible: true, activo: false });
    expect(tipo).toBe("application/x-amz-json-1.1");
  });

  it("armaElEnlaceAunqueFaltenAtributosYTomaSoloElCorreo", async () => {
    cognito({ GetUser: { datos: {} }, AssociateSoftwareToken: { datos: { SecretCode: "A" } } });
    const sin = await POST(peticion("POST"));
    expect((await sin.json()).enlace).toContain("Corte%20Limpio%3A?secret=A");

    cognito({
      GetUser: {
        datos: {
          UserAttributes: [
            { Name: "sub", Value: "s-1" },
            { Name: "email", Value: "b@c.mx" },
          ],
        },
      },
      AssociateSoftwareToken: { datos: { SecretCode: "A" } },
    });
    const con = await POST(peticion("POST"));
    expect((await con.json()).enlace).toContain("Limpio%3Ab%40c.mx?");
  });

  it("momentoDeAccesoDebeSerNumeroYAdmiteElLimiteExacto", () => {
    const conMomento = (momento: unknown) =>
      `a.${Buffer.from(JSON.stringify({ auth_time: momento })).toString("base64url")}.c`;
    expect(autenticacionReciente(conMomento("9999999999"))).toBe(false);
    expect(autenticacionReciente(conMomento(1_000), 1_300_000)).toBe(true);
    expect(autenticacionReciente(conMomento(1_000), 1_301_000)).toBe(false);
  });
});
