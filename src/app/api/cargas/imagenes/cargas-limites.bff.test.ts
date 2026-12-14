// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { MAX_BYTES_IMAGEN } from "@/shared/core/firmaImagen";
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
const ULID = "01JFA1234567890ABCDEFGHJKM";
const UUID_OK = "123e4567-e89b-42d3-a456-426614174000";
const URL_S3 = "https://s3.us-east-2.amazonaws.com/bucket-temp";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

function sesion(refreshToken?: string): string {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");
  return cifrarValor(
    {
      accessToken: "jwt-123",
      ...(refreshToken ? { refreshToken } : {}),
      expiresAt: Date.now() + 60_000,
      modo: "cognito",
    },
    SECRETO,
  );
}

function solicitudCarga(cookie: string, archivo: File, extra: Record<string, string> = {}): NextRequest {
  const form = new FormData();
  form.append("archivo", archivo);
  return new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
    method: "POST",
    headers: {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
      ...extra,
    },
    body: form,
  });
}

function firmaValida() {
  return HttpResponse.json(
    { cargas: [{ id: ULID, url: URL_S3, campos: { key: "cargas/a/b" }, expiraEn: "2026-12-13T19:00:00Z" }] },
    { status: 201 },
  );
}

function token401() {
  return HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "Token vencido." }, { status: 401 });
}

const ERROR_PESO = { codigo: "IMAGEN_INVALIDA", mensaje: "La imagen debe pesar entre 1 byte y 1.5 MB." };

describe("BFF cargas: límites, firma y renovación de sesión (Spec 008)", () => {
  it("una imagen vacía se rechaza por peso sin llamar al back", async () => {
    const res = await postCarga(solicitudCarga(sesion(), new File([], "v.jpg", { type: "image/jpeg" })));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual(ERROR_PESO);
  });

  it("una imagen de 1 byte pasa el peso y se rechaza por firma", async () => {
    const res = await postCarga(
      solicitudCarga(sesion(), new File([new Uint8Array([0xff])], "u.jpg", { type: "image/jpeg" })),
    );
    expect(await res.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "El archivo no corresponde a una imagen válida del formato declarado.",
    });
  });

  it("una imagen de más de 1.5 MB se rechaza por peso aunque el content-length sea pequeño", async () => {
    const bytes = new Uint8Array(MAX_BYTES_IMAGEN + 1);
    bytes.set(JPEG);
    const res = await postCarga(
      solicitudCarga(sesion(), new File([bytes], "g.jpg", { type: "image/jpeg" }), { "content-length": "100" }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual(ERROR_PESO);
  });

  it("una imagen de exactamente 1.5 MB sí se acepta", async () => {
    const bytes = new Uint8Array(MAX_BYTES_IMAGEN);
    bytes.set(JPEG);
    let tipoS3: string | null = null;
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", firmaValida),
      http.post(URL_S3, async ({ request }) => {
        const fd = await request.formData();
        const archivo = fd.get("file");
        tipoS3 = archivo instanceof File ? archivo.type : null;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const res = await postCarga(
      solicitudCarga(sesion(), new File([bytes], "g.jpg", { type: "image/jpeg" }), { "content-length": "100" }),
    );
    expect(res.status).toBe(201);
    expect(tipoS3).toBe("image/jpeg");
  });

  it("un content-length no numérico no bloquea la carga", async () => {
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", firmaValida),
      http.post(URL_S3, () => new HttpResponse(null, { status: 204 })),
    );
    const res = await postCarga(
      solicitudCarga(sesion(), new File([JPEG], "f.jpg", { type: "image/jpeg" }), { "content-length": "abc" }),
    );
    expect(res.status).toBe(201);
  });

  it("si el back responde 201 sin cargas devuelve 503", async () => {
    server.use(http.post("https://api.ejemplo.com/v1/cargas/imagenes", () => HttpResponse.json({}, { status: 201 })));
    const res = await postCarga(solicitudCarga(sesion(), new File([JPEG], "f.jpg", { type: "image/jpeg" })));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      codigo: "COPILOTO_NO_DISPONIBLE",
      mensaje: "No pudimos preparar la subida de la imagen. Intenta de nuevo.",
    });
  });

  it("renueva la sesión y la escribe en la cookie cuando la carga sale bien", async () => {
    let intentos = 0;
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", () => (++intentos === 1 ? token401() : firmaValida())),
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "jwt-renovado", expires_in: 3600, token_type: "Bearer" }),
      ),
      http.post(URL_S3, () => new HttpResponse(null, { status: 204 })),
    );
    const res = await postCarga(
      solicitudCarga(sesion("refresh-ok"), new File([JPEG], "f.jpg", { type: "image/jpeg" })),
    );
    expect(res.status).toBe(201);
    expect(res.headers.get("set-cookie")).toContain(NOMBRE_COOKIE_SESION_SEGURA);
    expect(res.headers.get("set-cookie")).not.toContain("Max-Age=0");
  });

  it("sin renovación la respuesta exitosa no toca la cookie", async () => {
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", firmaValida),
      http.post(URL_S3, () => new HttpResponse(null, { status: 204 })),
    );
    const res = await postCarga(solicitudCarga(sesion(), new File([JPEG], "f.jpg", { type: "image/jpeg" })));
    expect(res.status).toBe(201);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("renueva la sesión aunque el back luego responda con error", async () => {
    let intentos = 0;
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", () =>
        ++intentos === 1
          ? token401()
          : HttpResponse.json({ codigo: "LIMITE_EXCEDIDO", mensaje: "Muchas" }, { status: 429 }),
      ),
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ access_token: "jwt-renovado", expires_in: 3600, token_type: "Bearer" }),
      ),
    );
    const res = await postCarga(
      solicitudCarga(sesion("refresh-ok"), new File([JPEG], "f.jpg", { type: "image/jpeg" })),
    );
    expect(res.status).toBe(429);
    expect(res.headers.get("set-cookie")).toContain(NOMBRE_COOKIE_SESION_SEGURA);
    expect(res.headers.get("set-cookie")).not.toContain("Max-Age=0");
  });

  it("si la renovación falla limpia la cookie", async () => {
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", token401),
      http.post("https://auth.ejemplo.com/oauth2/token", () =>
        HttpResponse.json({ error: "invalid_grant" }, { status: 400 }),
      ),
    );
    const res = await postCarga(
      solicitudCarga(sesion("refresh-malo"), new File([JPEG], "f.jpg", { type: "image/jpeg" })),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("un error del back sin renovación no toca la cookie", async () => {
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", () =>
        HttpResponse.json({ codigo: "LIMITE_EXCEDIDO", mensaje: "Muchas" }, { status: 429 }),
      ),
    );
    const res = await postCarga(solicitudCarga(sesion(), new File([JPEG], "f.jpg", { type: "image/jpeg" })));
    expect(res.status).toBe(429);
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});

describe("BFF mensajes: respuestas exactas (Spec 008)", () => {
  function contexto(id = ULID) {
    return { params: Promise.resolve({ id }) };
  }

  function post(cookie: string, cuerpo: string, extra: Record<string, string> = {}) {
    return new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/mensajes`, {
      method: "POST",
      headers: {
        origin: "https://app.ejemplo.com",
        cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        "content-type": "application/json",
        "Idempotency-Key": UUID_OK,
        ...extra,
      },
      body: cuerpo,
    });
  }

  it("GET no exige Origin y reenvía al back con GET", async () => {
    const cookie = sesion();
    let metodo: string | null = null;
    server.use(
      http.all(`https://api.ejemplo.com/v1/cotizaciones/${ULID}/mensajes`, ({ request }) => {
        metodo = request.method;
        return HttpResponse.json({ turnos: [], maximoTurnos: 30 });
      }),
    );
    const res = await getMensajes(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/mensajes`, {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
      contexto(),
    );
    expect(res.status).toBe(200);
    expect(metodo).toBe("GET");
  });

  it("GET con id inválido responde el error exacto", async () => {
    const res = await getMensajes(
      new NextRequest("https://app.ejemplo.com/api/cotizaciones/x/mensajes", {
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${sesion()}` },
      }),
      contexto("x"),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El identificador de la cotización no es válido.",
    });
  });

  it("POST sin Origin u Origin ajeno responde 403 exacto", async () => {
    const cookie = sesion();
    const sinOrigen = await postMensajes(
      new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID}/mensajes`, {
        method: "POST",
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
        body: "{}",
      }),
      contexto(),
    );
    const esperado = { codigo: "NO_AUTENTICADO", mensaje: "Origen de solicitud no permitido." };
    expect(sinOrigen.status).toBe(403);
    expect(sinOrigen.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await sinOrigen.json()).toEqual(esperado);

    const ajeno = await postMensajes(post(cookie, '{"texto":"hola"}', { origin: "https://malo.ejemplo.com" }), contexto());
    expect(ajeno.status).toBe(403);
    expect(await ajeno.json()).toEqual(esperado);
  });

  it("POST valida id, clave y cuerpo con mensajes exactos", async () => {
    const cookie = sesion();
    const idMalo = await postMensajes(post(cookie, '{"texto":"hola"}'), contexto("x"));
    expect(await idMalo.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El identificador de la cotización no es válido.",
    });

    const sinClave = await postMensajes(post(cookie, '{"texto":"hola"}', { "Idempotency-Key": "no-uuid" }), contexto());
    expect(await sinClave.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Falta un encabezado Idempotency-Key UUID válido.",
    });

    const grande = await postMensajes(post(cookie, JSON.stringify({ texto: "a".repeat(9000) })), contexto());
    expect(grande.status).toBe(400);
    expect((await grande.json()).codigo).toBe("PARAMETROS_INVALIDOS");

    const noJson = await postMensajes(post(cookie, "{no json"), contexto());
    expect(await noJson.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "El cuerpo de la solicitud no es JSON válido.",
    });

    const invalido = await postMensajes(post(cookie, '{"texto":""}'), contexto());
    expect(await invalido.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Envía un mensaje de hasta 2000 caracteres o hasta 3 imágenes válidas.",
    });
  });
});
