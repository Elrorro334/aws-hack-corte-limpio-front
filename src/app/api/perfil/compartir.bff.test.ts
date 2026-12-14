// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { PUT as putCliente } from "../cotizaciones/[id]/cliente/route";
import {
  DELETE as deleteCompartido,
  GET as getCompartido,
  PUT as putCompartido,
} from "../cotizaciones/[id]/compartido/route";
import { GET as getPerfil, PUT as putPerfil } from "./route";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

const SECRETO = "12345678901234567890123456789012";
const ULID = "01JFA1234567890ABCDEFGHJKM";
const TOKEN_SECRETO = "A".repeat(43);

function stubProduccionConSesion(): string {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");

  return cifrarValor(
    { accessToken: "jwt-acceso-secreto", expiresAt: Date.now() + 60_000, modo: "cognito" },
    SECRETO,
  );
}

describe("BFF perfil, cliente y compartido (T-005, NFR-007-01, NFR-007-02)", () => {
  it("rechazaOriginAusenteOAjenoCon403SinLlamarAlBack", async () => {
    const cookie = stubProduccionConSesion();

    const casos = [
      () =>
        putPerfil(
          new NextRequest("https://app.ejemplo.com/api/perfil", {
            method: "PUT",
            headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
            body: JSON.stringify({ nombreTaller: "Taller" }),
          }),
        ),
      () =>
        putPerfil(
          new NextRequest("https://app.ejemplo.com/api/perfil", {
            method: "PUT",
            headers: {
              origin: "https://atacante.com",
              cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
            },
            body: JSON.stringify({ nombreTaller: "Taller" }),
          }),
        ),
      () =>
        putCliente(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/cliente`, {
            method: "PUT",
            headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
            body: JSON.stringify({ cliente: "Sra. López" }),
          }),
          { params: Promise.resolve({ id: ULID }) },
        ),
      () =>
        putCompartido(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
            method: "PUT",
            headers: {
              origin: "https://atacante.com",
              cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
            },
            body: "{}",
          }),
          { params: Promise.resolve({ id: ULID }) },
        ),
      () =>
        deleteCompartido(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
            method: "DELETE",
            headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
          }),
          { params: Promise.resolve({ id: ULID }) },
        ),
    ];

    for (const ejecutar of casos) {
      const res = await ejecutar();
      expect(res.status).toBe(403);
      expect(res.headers.get("Cache-Control")).toBe("private, no-store");
      expect(await res.json()).toEqual({
        codigo: "NO_AUTENTICADO",
        mensaje: "Origen de solicitud no permitido.",
      });
    }

    // PUT compartido sin header origin -> 403 exacto
    const sinOriginComp = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
        body: "{}",
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(sinOriginComp.status).toBe(403);
    expect(await sinOriginComp.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "Origen de solicitud no permitido.",
    });
  });

  it("rechazaCuerposInvalidosCamposExtraYUlidInvalidoCon400SinLlamarAlBack", async () => {
    const cookie = stubProduccionConSesion();
    const headers = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    const resPerfilNoJson = await putPerfil(
      new NextRequest("https://app.ejemplo.com/api/perfil", {
        method: "PUT",
        headers,
        body: "{roto",
      }),
    );
    expect(resPerfilNoJson.status).toBe(400);
    expect(await resPerfilNoJson.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El cuerpo de la solicitud no es JSON válido.",
    });

    const resPerfilExtra = await putPerfil(
      new NextRequest("https://app.ejemplo.com/api/perfil", {
        method: "PUT",
        headers,
        body: JSON.stringify({ nombreTaller: "Taller", extra: 1 }),
      }),
    );
    expect(resPerfilExtra.status).toBe(400);
    expect(await resPerfilExtra.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los datos del taller no son válidos.",
    });

    // Límites exactos de ESQUEMA_PERFIL
    for (const malo of [
      { nombreTaller: "   " },
      { nombreTaller: "Taller", telefono: "15512345678" },
      { nombreTaller: "Taller", telefono: "55123456789" },
      { nombreTaller: "Taller", correo: `${"a".repeat(116)}@b.mx` },
      { nombreTaller: "Taller", ciudad: "X".repeat(61) },
      { nombreTaller: "Taller", vigenciaDias: 0 },
      { nombreTaller: "Taller", vigenciaDias: 91 },
      { nombreTaller: "Taller", condiciones: "C".repeat(601) },
      { nombreTaller: "Taller", plantillaMensaje: "Sin link" },
      { nombreTaller: "Taller", plantillaMensaje: "Hola {malo} {enlace}" },
    ]) {
      const r = await putPerfil(
        new NextRequest("https://app.ejemplo.com/api/perfil", {
          method: "PUT",
          headers,
          body: JSON.stringify(malo),
        }),
      );
      expect(r.status).toBe(400);
    }

    const resClienteNoJson = await putCliente(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/cliente`, {
        method: "PUT",
        headers,
        body: "{malo",
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(resClienteNoJson.status).toBe(400);
    expect(await resClienteNoJson.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El cuerpo de la solicitud no es JSON válido.",
    });

    for (const ulidMalo of ["invalido", `X${ULID}`, `${ULID}X`]) {
      const resClienteUlidMalo = await putCliente(
        new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ulidMalo}/cliente`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ cliente: "Sra. López" }),
        }),
        { params: Promise.resolve({ id: ulidMalo }) },
      );
      expect(resClienteUlidMalo.status).toBe(400);
      expect(await resClienteUlidMalo.json()).toEqual({
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El identificador de la cotización no es válido.",
      });
    }

    const resClienteVacio = await putCliente(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/cliente`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ cliente: "   " }),
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(resClienteVacio.status).toBe(400);
    expect(await resClienteVacio.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El nombre del cliente debe tener entre 1 y 120 caracteres.",
    });

    const resCompartidoUlidMalo = await putCompartido(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/invalido/compartido", {
        method: "PUT",
        headers,
        body: "{}",
      }),
      { params: Promise.resolve({ id: "invalido" }) },
    );
    expect(resCompartidoUlidMalo.status).toBe(400);
    expect(await resCompartidoUlidMalo.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El identificador de la cotización no es válido.",
    });

    const resCompartidoExtra = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ telefonoCliente: "5512345678" }),
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(resCompartidoExtra.status).toBe(400);
    expect(await resCompartidoExtra.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Las opciones para compartir no son válidas.",
    });

    const resCompartidoGrande = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers: { ...headers, "content-length": "1025" },
        body: "{}",
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(resCompartidoGrande.status).toBe(400);
    expect(await resCompartidoGrande.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "La solicitud excede el límite permitido de 1 KB.",
    });

    // Cuerpo > 1024 bytes sin content-length header -> 400
    const resCompartidoCuerpoGrande = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers,
        body: `{"x":"${"a".repeat(1025)}"}`,
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(resCompartidoCuerpoGrande.status).toBe(400);
    expect(await resCompartidoCuerpoGrande.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "La solicitud excede el límite permitido de 1 KB.",
    });

    // Error al leer request.text() en PUT compartido -> 400
    const reqTextoRoto = {
      method: "PUT",
      url: `https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`,
      headers: new Headers(headers),
      cookies: new NextRequest("https://app.ejemplo.com", { headers }).cookies,
      text: () => Promise.reject(new Error("abort")),
    } as unknown as NextRequest;
    const resTextoRoto = await putCompartido(reqTextoRoto, { params: Promise.resolve({ id: ULID }) });
    expect(resTextoRoto.status).toBe(400);
    expect(await resTextoRoto.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El cuerpo de la solicitud no es JSON válido.",
    });

    const resCompartidoNoJson = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers,
        body: "{roto",
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(resCompartidoNoJson.status).toBe(400);
    expect(await resCompartidoNoJson.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El cuerpo de la solicitud no es JSON válido.",
    });

    const resGetUlidMalo = await getCompartido(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/malo/compartido", {
        method: "GET",
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
      { params: Promise.resolve({ id: "malo" }) },
    );
    expect(resGetUlidMalo.status).toBe(400);
    expect(await resGetUlidMalo.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El identificador de la cotización no es válido.",
    });

    const resDeleteUlidMalo = await deleteCompartido(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/malo/compartido", {
        method: "DELETE",
        headers,
      }),
      { params: Promise.resolve({ id: "malo" }) },
    );
    expect(resDeleteUlidMalo.status).toBe(400);
    expect(await resDeleteUlidMalo.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El identificador de la cotización no es válido.",
    });
  });

  it("reenviaOperacionesValidasSinRegistrarTokensNiDatosPersonalesEnLogs", async () => {
    const cookie = stubProduccionConSesion();
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    server.use(
      http.get("https://api.ejemplo.com/v1/perfil", () =>
        HttpResponse.json({
          nombreTaller: "Aluminios Privados",
          telefono: "5512345678",
          vigenciaDias: 15,
          plantillaMensaje: "Hola {enlace}",
          actualizadoEn: "2026-12-13T18:00:00Z",
        }),
      ),
      http.put("https://api.ejemplo.com/v1/perfil", async ({ request }) => {
        const body = await request.json();
        return HttpResponse.json({
          ...(body as Record<string, unknown>),
          actualizadoEn: "2026-12-13T18:00:00Z",
        });
      }),
      http.put(`https://api.ejemplo.com/v1/cotizaciones/${ULID}/cliente`, async ({ request }) => {
        const body = (await request.json()) as { cliente: string };
        return HttpResponse.json({ id: ULID, cliente: body.cliente });
      }),
      http.get(`https://api.ejemplo.com/v1/cotizaciones/${ULID}/compartido`, () =>
        HttpResponse.json({
          token: TOKEN_SECRETO,
          ruta: `/c/${TOKEN_SECRETO}`,
          creadoEn: "2026-12-13T18:00:00Z",
          instantaneaEn: "2026-12-13T18:00:00Z",
          expiraEn: "2026-12-28T23:59:59Z",
          vistas: 2,
          desactualizado: false,
          plantillaMensaje: "Hola {enlace}",
        }),
      ),
      http.put(`https://api.ejemplo.com/v1/cotizaciones/${ULID}/compartido`, () =>
        HttpResponse.json({
          token: TOKEN_SECRETO,
          ruta: `/c/${TOKEN_SECRETO}`,
          creadoEn: "2026-12-13T18:00:00Z",
          instantaneaEn: "2026-12-13T18:00:00Z",
          expiraEn: "2026-12-28T23:59:59Z",
          vistas: 0,
          desactualizado: false,
          plantillaMensaje: "Hola {enlace}",
        }),
      ),
      http.delete(
        `https://api.ejemplo.com/v1/cotizaciones/${ULID}/compartido`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    const headers = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    const rGetPerfil = await getPerfil(
      new NextRequest("https://app.ejemplo.com/api/perfil", { headers }),
    );
    expect(rGetPerfil.status).toBe(200);
    expect(rGetPerfil.headers.get("Cache-Control")).toBe("private, no-store");

    const rPutPerfil = await putPerfil(
      new NextRequest("https://app.ejemplo.com/api/perfil", {
        method: "PUT",
        headers,
        body: JSON.stringify({
          nombreTaller: "  Aluminios Privados  ",
          telefono: "5512345678",
          correo: "  ventas@taller.mx  ",
          ciudad: "  Monterrey  ",
          vigenciaDias: 90,
          condiciones: "  50 % anticipo  ",
          plantillaMensaje: "Hola {cliente} {folio} {taller} {total} {enlace}",
        }),
      }),
    );
    expect(rPutPerfil.status).toBe(200);

    // PUT compartido con espacios en blanco y con tamaño exacto 1024 bytes pasan
    const rPutCompEspacios = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers,
        body: "   ",
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(rPutCompEspacios.status).toBe(200);

    const cuerpo1024 = `${" ".repeat(1022)}{}`;
    const rPutComp1024 = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers: { ...headers, "content-length": "1024" },
        body: cuerpo1024,
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(rPutComp1024.status).toBe(200);

    const rCliente = await putCliente(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/cliente`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ cliente: "Sra. López" }),
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(rCliente.status).toBe(200);
    expect(await rCliente.json()).toEqual({ id: ULID, cliente: "Sra. López" });

    const rGetComp = await getCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, { headers }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(rGetComp.status).toBe(200);

    const rPutCompVacio = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers,
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(rPutCompVacio.status).toBe(200);

    const rPutCompNuevo = await putCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ vigenciaDias: 30, nuevoEnlace: true }),
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(rPutCompNuevo.status).toBe(200);

    const rDelComp = await deleteCompartido(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
        method: "DELETE",
        headers,
      }),
      { params: Promise.resolve({ id: ULID }) },
    );
    expect(rDelComp.status).toBe(204);
    expect(rDelComp.headers.get("Cache-Control")).toBe("private, no-store");

    // NFR-007-02: ningún logger recibió tokens, cuerpos ni datos del perfil
    expect(logSpy).not.toHaveBeenCalled();
    expect(infoSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("sinSesionResponde401EnTodasLasRutas", async () => {
    stubProduccionConSesion();
    const headers = { origin: "https://app.ejemplo.com" };

    expect((await getPerfil(new NextRequest("https://app.ejemplo.com/api/perfil"))).status).toBe(
      401,
    );
    expect(
      (
        await putPerfil(
          new NextRequest("https://app.ejemplo.com/api/perfil", {
            method: "PUT",
            headers,
            body: "{}",
          }),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await putCliente(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/cliente`, {
            method: "PUT",
            headers,
            body: "{}",
          }),
          { params: Promise.resolve({ id: ULID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await getCompartido(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`),
          { params: Promise.resolve({ id: ULID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await putCompartido(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
            method: "PUT",
            headers,
            body: "{}",
          }),
          { params: Promise.resolve({ id: ULID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await deleteCompartido(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/compartido`, {
            method: "DELETE",
            headers,
          }),
          { params: Promise.resolve({ id: ULID }) },
        )
      ).status,
    ).toBe(401);
  });
});
