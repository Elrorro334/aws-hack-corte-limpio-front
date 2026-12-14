// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { GET as getMensajes, POST as postMensajes } from "../../cotizaciones/[id]/mensajes/route";
import { POST as postCarga } from "./route";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

const SECRETO = "12345678901234567890123456789012";
const ULID_1 = "01JFA1234567890ABCDEFGHJKM";
const ULID_2 = "01JFA1234567890ABCDEFGHJKN";
const ULID_3 = "01JFA1234567890ABCDEFGHJKP";
const ULID_4 = "01JFA1234567890ABCDEFGHJKQ";
const UUID_OK = "123e4567-e89b-42d3-a456-426614174000";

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

describe("BFF cargas de imágenes y mensajes (Spec 008 T-004, T-005, CA-008-02)", () => {
  it("CA_008_02_CargaImagenValidaOrdenDeCamposS3YRespondeIdSoloEn204", async () => {
    const cookie = stubProduccionConSesion();
    const ordenClavesS3: string[] = [];

    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", () =>
        HttpResponse.json(
          {
            cargas: [
              {
                id: ULID_1,
                url: "https://s3.us-east-2.amazonaws.com/bucket-temp",
                campos: {
                  key: "cargas/abc/01JFA",
                  "Content-Type": "image/jpeg",
                  Policy: "pol",
                  "X-Amz-Signature": "sig",
                },
                expiraEn: "2026-12-13T19:00:00Z",
              },
            ],
          },
          { status: 201 },
        ),
      ),
      http.post("https://s3.us-east-2.amazonaws.com/bucket-temp", async ({ request }) => {
        const fd = await request.formData();
        for (const [k] of fd.entries()) {
          ordenClavesS3.push(k);
        }
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const bytesJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const form = new FormData();
    form.append("archivo", new File([bytesJpeg], "foto.jpg", { type: "image/jpeg" }));

    const res = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers: {
          origin: "https://app.ejemplo.com",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: form,
      }),
    );

    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual({ id: ULID_1 });
    expect(ordenClavesS3).toEqual([
      "key",
      "Content-Type",
      "Policy",
      "X-Amz-Signature",
      "file",
    ]);
  });

  it("CA_008_02_RechazaTxtRenombradoAJpgSinLlamarAlBackYManejaS3403", async () => {
    const cookie = stubProduccionConSesion();
    const headers = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    // Sin Origin -> 403
    expect(
      (
        await postCarga(
          new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
            method: "POST",
            headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
          }),
        )
      ).status,
    ).toBe(403);

    // Content-Length > 1_600_000 -> 400 sin llamar al back
    expect(
      (
        await postCarga(
          new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
            method: "POST",
            headers: { ...headers, "content-length": "1700000" },
          }),
        )
      ).status,
    ).toBe(400);

    // .txt renombrado a .jpg -> 400 IMAGEN_INVALIDA sin llamar al back
    const formTxt = new FormData();
    formTxt.append("archivo", new File(["no soy jpeg"], "falsa.jpg", { type: "image/jpeg" }));
    const rFalsa = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formTxt,
      }),
    );
    expect(rFalsa.status).toBe(400);
    expect((await rFalsa.json()).codigo).toBe("IMAGEN_INVALIDA");

    // S3 devuelve 403 -> BFF responde 502 sin filtrar URL ni firma
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", () =>
        HttpResponse.json(
          {
            cargas: [
              {
                id: ULID_1,
                url: "https://s3.us-east-2.amazonaws.com/bucket-temp",
                campos: { key: "k" },
                expiraEn: "2026-12-13T19:00:00Z",
              },
            ],
          },
          { status: 201 },
        ),
      ),
      http.post(
        "https://s3.us-east-2.amazonaws.com/bucket-temp",
        () => new HttpResponse("AccessDenied", { status: 403 }),
      ),
    );

    const bytesJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const formOk = new FormData();
    formOk.append("archivo", new File([bytesJpeg], "foto.jpg", { type: "image/jpeg" }));
    const rS3Err = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formOk,
      }),
    );
    expect(rS3Err.status).toBe(502);
    const bodyErr = JSON.stringify(await rS3Err.json());
    expect(bodyErr).not.toContain("bucket-temp");
  });

  it("mensajes_ValidaIdempotencyKeyCuerpoLimite8KbYReenviaAlBack", async () => {
    const cookie = stubProduccionConSesion();
    const headersBase = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    // Sin Idempotency-Key -> 400
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: headersBase,
            body: JSON.stringify({ texto: "Hola" }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(400);

    // Cuerpo vacío (sin texto ni imágenes) -> 400
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { ...headersBase, "Idempotency-Key": UUID_OK },
            body: JSON.stringify({ texto: "   " }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(400);

    // 4 imágenes -> 400
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { ...headersBase, "Idempotency-Key": UUID_OK },
            body: JSON.stringify({ imagenes: [ULID_1, ULID_2, ULID_3, ULID_4] }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(400);

    // > 8 KB -> 400
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { ...headersBase, "Idempotency-Key": UUID_OK, "content-length": "8193" },
            body: JSON.stringify({ texto: "a" }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(400);

    // GET y POST válidos
    let keyRecibida: string | null = null;
    server.use(
      http.get(`https://api.ejemplo.com/v1/cotizaciones/${ULID_1}/mensajes`, () =>
        HttpResponse.json({ turnos: [], maximoTurnos: 30 }),
      ),
      http.post(`https://api.ejemplo.com/v1/cotizaciones/${ULID_1}/mensajes`, ({ request }) => {
        keyRecibida = request.headers.get("Idempotency-Key");
        return HttpResponse.json({
          cotizacion: { id: ULID_1 },
          mensaje: {
            turno: 2,
            texto: "Agrega cancel",
            imagenes: 1,
            respuesta: "Listo.",
            cambios: { agregadas: ["p2"], actualizadas: [], eliminadas: [] },
            creadoEn: "2026-12-13T18:00:00Z",
          },
        });
      }),
    );

    const rGet = await getMensajes(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
      { params: Promise.resolve({ id: ULID_1 }) },
    );
    expect(rGet.status).toBe(200);
    expect(rGet.headers.get("Cache-Control")).toBe("private, no-store");

    const rPost = await postMensajes(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
        method: "POST",
        headers: { ...headersBase, "Idempotency-Key": UUID_OK },
        body: JSON.stringify({ texto: "Agrega cancel", imagenes: [ULID_2] }),
      }),
      { params: Promise.resolve({ id: ULID_1 }) },
    );
    expect(rPost.status).toBe(200);
    expect(keyRecibida).toBe(UUID_OK);
  });
});
