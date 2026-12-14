// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { PUT } from "./route";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

const SECRETO = "12345678901234567890123456789012";
const ULID_VALIDO = "01JFA1234567890ABCDEFGHJKM";

function stubProduccionConSesion(): string {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");

  return cifrarValor(
    { accessToken: "jwt-123", expiresAt: Date.now() + 60_000, modo: "cognito" },
    SECRETO,
  );
}

describe("BFF PUT /api/cotizaciones/[id]/archivo", () => {
  it("CA_004_10_OriginAjenoOAusenteResponde403SinLlamarAlBack", async () => {
    const cookie = stubProduccionConSesion();

    const ajeno = await PUT(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_VALIDO}/archivo`, {
        method: "PUT",
        headers: {
          origin: "https://atacante.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: JSON.stringify({ archivada: true }),
      }),
      { params: Promise.resolve({ id: ULID_VALIDO }) },
    );
    expect(ajeno.status).toBe(403);
    expect(ajeno.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await ajeno.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "Origen de solicitud no permitido.",
    });

    const ausente = await PUT(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_VALIDO}/archivo`, {
        method: "PUT",
        headers: {
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: JSON.stringify({ archivada: true }),
      }),
      { params: Promise.resolve({ id: ULID_VALIDO }) },
    );
    expect(ausente.status).toBe(403);
    expect(ausente.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await ausente.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "Origen de solicitud no permitido.",
    });
  });

  it("sinSesionResponde401SinLlamarAlBack", async () => {
    stubProduccionConSesion();

    const res = await PUT(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_VALIDO}/archivo`, {
        method: "PUT",
        headers: { origin: "https://app.ejemplo.com" },
        body: JSON.stringify({ archivada: true }),
      }),
      { params: Promise.resolve({ id: ULID_VALIDO }) },
    );

    expect(res.status).toBe(401);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it.each([
    "no-es-ulid",
    "01jfa1234567890abcdefghjkm",
    "01IFA1234567890ABCDEFGHJKM",
    `X${ULID_VALIDO}`,
    `${ULID_VALIDO}X`,
    "../otro",
  ])(
    "CA_004_10_IdInvalido %s Responde400SinLlamarAlBack",
    async (idInvalido) => {
      const cookie = stubProduccionConSesion();

      const res = await PUT(
        new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${encodeURIComponent(idInvalido)}/archivo`, {
          method: "PUT",
          headers: {
            origin: "https://app.ejemplo.com",
            cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
          },
          body: JSON.stringify({ archivada: true }),
        }),
        { params: Promise.resolve({ id: idInvalido }) },
      );

      expect(res.status).toBe(400);
      expect(res.headers.get("Cache-Control")).toBe("private, no-store");
      expect(await res.json()).toEqual({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El identificador de la cotización no es válido.",
      });
    },
  );

  it.each([
    JSON.stringify({ archivada: "true" }),
    JSON.stringify({ archivada: true, extra: 1 }),
    JSON.stringify({}),
    "null",
    "{malo",
  ])("CA_004_10_CuerpoInvalido %s Responde400SinLlamarAlBack", async (cuerpo) => {
    const cookie = stubProduccionConSesion();

    const res = await PUT(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_VALIDO}/archivo`, {
        method: "PUT",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: cuerpo,
      }),
      { params: Promise.resolve({ id: ULID_VALIDO }) },
    );

    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const json = (await res.json()) as { codigo: string; mensaje: string };
    expect(json.codigo).toBe("PARAMETROS_INVALIDOS");
    expect(json.mensaje.length).toBeGreaterThan(5);
  });

  it("CA_004_10_CuerpoMayorA1KbResponde400SinLlamarAlBackYExacto1KbPasa", async () => {
    const cookie = stubProduccionConSesion();
    const base = '{"archivada":true}';
    const grande = base + " ".repeat(1025 - Buffer.byteLength(base, "utf8"));

    const resGrande = await PUT(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_VALIDO}/archivo`, {
        method: "PUT",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: grande,
      }),
      { params: Promise.resolve({ id: ULID_VALIDO }) },
    );
    expect(resGrande.status).toBe(400);
    expect(resGrande.headers.get("Cache-Control")).toBe("private, no-store");

    let cuerpoRecibido: unknown = null;
    server.use(
      http.put(`https://api.ejemplo.com/v1/cotizaciones/${ULID_VALIDO}/archivo`, async ({ request }) => {
        cuerpoRecibido = await request.json();
        return HttpResponse.json({ id: ULID_VALIDO, archivada: true });
      }),
    );

    const exacto = base + " ".repeat(1024 - Buffer.byteLength(base, "utf8"));
    const resExacto = await PUT(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_VALIDO}/archivo`, {
        method: "PUT",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
          "content-length": "1024",
        },
        body: exacto,
      }),
      { params: Promise.resolve({ id: ULID_VALIDO }) },
    );

    expect(resExacto.status).toBe(200);
    expect(resExacto.headers.get("Cache-Control")).toBe("private, no-store");
    expect(cuerpoRecibido).toEqual({ archivada: true });
  });

  it("propaga404DelBackConNoStore", async () => {
    const cookie = stubProduccionConSesion();
    server.use(
      http.put(`https://api.ejemplo.com/v1/cotizaciones/${ULID_VALIDO}/archivo`, () =>
        HttpResponse.json(
          { codigo: "COTIZACION_NO_ENCONTRADA", mensaje: "No encontrada." },
          { status: 404 },
        ),
      ),
    );

    const res = await PUT(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_VALIDO}/archivo`, {
        method: "PUT",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: JSON.stringify({ archivada: false }),
      }),
      { params: Promise.resolve({ id: ULID_VALIDO }) },
    );

    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual({
      codigo: "COTIZACION_NO_ENCONTRADA",
      mensaje: "No encontrada.",
    });
  });
});
