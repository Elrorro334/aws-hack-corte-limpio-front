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
    let cuerpoEnviadoBack: unknown = null;
    let archivoS3Nombre: string | null = null;
    let archivoS3Bytes = 0;

    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", async ({ request }) => {
        cuerpoEnviadoBack = await request.json();
        return HttpResponse.json(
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
        );
      }),
      http.post("https://s3.us-east-2.amazonaws.com/bucket-temp", async ({ request }) => {
        const fd = await request.formData();
        for (const [k, v] of fd.entries()) {
          ordenClavesS3.push(k);
          if (k === "file" && v instanceof File) {
            archivoS3Nombre = v.name;
            archivoS3Bytes = v.size;
          }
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
          "content-length": "1600000",
          cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
        },
        body: form,
      }),
    );

    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual({ id: ULID_1 });
    expect(cuerpoEnviadoBack).toEqual({ imagenes: [{ tipo: "image/jpeg", bytes: 6 }] });
    expect(archivoS3Nombre).toBe("imagen");
    expect(archivoS3Bytes).toBe(6);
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

    // Sin Origin -> 403 exacto
    const rSinOrigin = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
      }),
    );
    expect(rSinOrigin.status).toBe(403);
    expect(await rSinOrigin.json()).toEqual({
      codigo: "NO_AUTENTICADO",
      mensaje: "Origen de solicitud no permitido.",
    });

    // Origin ajeno -> 403
    expect(
      (
        await postCarga(
          new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
            method: "POST",
            headers: {
              origin: "https://evil.com",
              cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
            },
          }),
        )
      ).status,
    ).toBe(403);

    // Content-Length > 1_600_000 -> 400 exacto sin llamar al back
    const rLen = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers: { ...headers, "content-length": "1600001" },
      }),
    );
    expect(rLen.status).toBe(400);
    expect(await rLen.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "La imagen excede el tamaño máximo permitido (1.5 MB).",
    });

    // .txt renombrado a .jpg -> 400 IMAGEN_INVALIDA exacto sin llamar al back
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
    expect(await rFalsa.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "El archivo no corresponde a una imagen válida del formato declarado.",
    });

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
    const jsonS3Err = await rS3Err.json();
    expect(jsonS3Err).toEqual({
      codigo: "COPILOTO_NO_DISPONIBLE",
      mensaje: "No pudimos guardar la imagen. Intenta de nuevo.",
    });
    expect(JSON.stringify(jsonS3Err)).not.toContain("bucket-temp");
  });

  it("cargaImagen_CubreValidacionesDeArchivoErroresDelBackYRedS3", async () => {
    const cookie = stubProduccionConSesion();
    const headers = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    // Sin sesión -> 401
    expect(
      (
        await postCarga(
          new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
            method: "POST",
            headers: { origin: "https://app.ejemplo.com" },
          }),
        )
      ).status,
    ).toBe(401);

    // Body que no es multipart -> 400 exacto
    const rNoMulti = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(rNoMulti.status).toBe(400);
    expect(await rNoMulti.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "La solicitud debe enviarse como multipart/form-data con una imagen.",
    });

    // 0 archivos (solo texto) -> 400 exacto
    const formVacio = new FormData();
    formVacio.append("campo", "texto");
    const rCeroArch = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formVacio,
      }),
    );
    expect(rCeroArch.status).toBe(400);
    expect(await rCeroArch.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "Envía exactamente una imagen por solicitud.",
    });

    // 2 archivos -> 400 exacto
    const bytesJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const formDos = new FormData();
    formDos.append("a", new File([bytesJpeg], "a.jpg", { type: "image/jpeg" }));
    formDos.append("b", new File([bytesJpeg], "b.jpg", { type: "image/jpeg" }));
    expect(
      (
        await postCarga(
          new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
            method: "POST",
            headers,
            body: formDos,
          }),
        )
      ).status,
    ).toBe(400);

    // Tipo MIME no permitido -> 400 exacto
    const formGif = new FormData();
    formGif.append("a", new File([bytesJpeg], "a.gif", { type: "image/gif" }));
    const rGif = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formGif,
      }),
    );
    expect(rGif.status).toBe(400);
    expect(await rGif.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "Solo se permiten imágenes JPEG, PNG o WebP.",
    });

    // Archivo vacío (0 bytes) -> 400 exacto
    const formCero = new FormData();
    formCero.append("a", new File([], "vacio.jpg", { type: "image/jpeg" }));
    const rCeroBytes = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formCero,
      }),
    );
    expect(rCeroBytes.status).toBe(400);
    expect(await rCeroBytes.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "La imagen debe pesar entre 1 byte y 1.5 MB.",
    });

    // Archivo > 1.5 MB -> 400 exacto
    const grande = new Uint8Array(1_572_865);
    grande[0] = 0xff;
    grande[1] = 0xd8;
    grande[2] = 0xff;
    const formGrande = new FormData();
    formGrande.append("a", new File([grande], "grande.jpg", { type: "image/jpeg" }));
    const rGrande = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formGrande,
      }),
    );
    expect(rGrande.status).toBe(400);
    expect(await rGrande.json()).toEqual({
      codigo: "IMAGEN_INVALIDA",
      mensaje: "La imagen debe pesar entre 1 byte y 1.5 MB.",
    });

    // Archivo de tamaño exacto 1.5 MB (1_572_864 bytes) SÍ pasa validación
    const exacto = new Uint8Array(1_572_864);
    exacto[0] = 0xff;
    exacto[1] = 0xd8;
    exacto[2] = 0xff;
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
      http.post("https://s3.us-east-2.amazonaws.com/bucket-temp", () => new HttpResponse(null, { status: 204 })),
    );
    const formExacto = new FormData();
    formExacto.append("a", new File([exacto], "exacto.jpg", { type: "image/jpeg" }));
    expect(
      (
        await postCarga(
          new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
            method: "POST",
            headers,
            body: formExacto,
          }),
        )
      ).status,
    ).toBe(201);

    // Backend devuelve 429 -> propaga error sin caché
    server.use(
      http.post("https://api.ejemplo.com/v1/cargas/imagenes", () =>
        HttpResponse.json(
          { codigo: "LIMITE_EXCEDIDO", mensaje: "Espera" },
          { status: 429, headers: { "Retry-After": "10" } },
        ),
      ),
    );
    const formOk1 = new FormData();
    formOk1.append("a", new File([bytesJpeg], "a.jpg", { type: "image/jpeg" }));
    const rBackErr = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formOk1,
      }),
    );
    expect(rBackErr.status).toBe(429);
    expect(rBackErr.headers.get("Retry-After")).toBe("10");

    // Backend devuelve 201 con firma incompleta (sin cargas, sin url, sin campos) -> 503 exacto
    for (const respFirma of [
      { cargas: [] },
      { cargas: [{ id: ULID_1, campos: { key: "k" } }] },
      { cargas: [{ id: ULID_1, url: "https://s3.us-east-2.amazonaws.com/b" }] },
    ]) {
      server.use(
        http.post("https://api.ejemplo.com/v1/cargas/imagenes", () =>
          HttpResponse.json(respFirma, { status: 201 }),
        ),
      );
      const formOk2 = new FormData();
      formOk2.append("a", new File([bytesJpeg], "a.jpg", { type: "image/jpeg" }));
      const r503Firma = await postCarga(
        new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
          method: "POST",
          headers,
          body: formOk2,
        }),
      );
      expect(r503Firma.status).toBe(503);
      expect(await r503Firma.json()).toEqual({
        codigo: "COPILOTO_NO_DISPONIBLE",
        mensaje: "No pudimos preparar la subida de la imagen. Intenta de nuevo.",
      });
    }

    // S3 falla con error de red -> 503 exacto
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
      http.post("https://s3.us-east-2.amazonaws.com/bucket-temp", () => HttpResponse.error()),
    );
    const formOk3 = new FormData();
    formOk3.append("a", new File([bytesJpeg], "a.jpg", { type: "image/jpeg" }));
    const rS3Red = await postCarga(
      new NextRequest("https://app.ejemplo.com/api/cargas/imagenes", {
        method: "POST",
        headers,
        body: formOk3,
      }),
    );
    expect(rS3Red.status).toBe(503);
    expect(await rS3Red.json()).toEqual({
      codigo: "COPILOTO_NO_DISPONIBLE",
      mensaje: "La subida de la imagen tardó demasiado. Intenta de nuevo.",
    });
  });

  it("mensajes_ValidaOrigenSesionUlidCamposExtraYDuplicados", async () => {
    const cookie = stubProduccionConSesion();
    const headersBase = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    // GET sin sesión -> 401
    expect(
      (
        await getMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(401);

    // GET con ULID inválido -> 400
    expect(
      (
        await getMensajes(
          new NextRequest("https://app.ejemplo.com/api/cotizaciones/invalido/mensajes", {
            headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
          }),
          { params: Promise.resolve({ id: "invalido" }) },
        )
      ).status,
    ).toBe(400);

    // POST sin Origin -> 403
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}` },
            body: "{}",
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(403);

    // POST sin sesión -> 401
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { origin: "https://app.ejemplo.com", "Idempotency-Key": UUID_OK },
            body: "{}",
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(401);

    // POST con ULID/UUID con prefijo o sufijo (anclaje regex) -> 400
    for (const idMalo of ["mal-id", `X${ULID_1}`, `${ULID_1}X`]) {
      expect(
        (
          await postMensajes(
            new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${idMalo}/mensajes`, {
              method: "POST",
              headers: { ...headersBase, "Idempotency-Key": UUID_OK },
              body: JSON.stringify({ texto: "hola" }),
            }),
            { params: Promise.resolve({ id: idMalo }) },
          )
        ).status,
      ).toBe(400);
    }
    for (const uuidMalo of [`X${UUID_OK}`, `${UUID_OK}X`]) {
      expect(
        (
          await postMensajes(
            new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
              method: "POST",
              headers: { ...headersBase, "Idempotency-Key": uuidMalo },
              body: JSON.stringify({ texto: "hola" }),
            }),
            { params: Promise.resolve({ id: ULID_1 }) },
          )
        ).status,
      ).toBe(400);
    }

    // POST con imagenes vacío [] y sin texto -> 400
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { ...headersBase, "Idempotency-Key": UUID_OK },
            body: JSON.stringify({ imagenes: [] }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(400);

    // POST solo con imagen válida (sin texto) -> 200
    server.use(
      http.post(`https://api.ejemplo.com/v1/cotizaciones/${ULID_1}/mensajes`, () =>
        HttpResponse.json({ cotizacion: { id: ULID_1 }, mensaje: { turno: 2 } }),
      ),
    );
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { ...headersBase, "Idempotency-Key": UUID_OK },
            body: JSON.stringify({ imagenes: [ULID_2] }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(200);

    // POST con imágenes duplicadas -> 400
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { ...headersBase, "Idempotency-Key": UUID_OK },
            body: JSON.stringify({ imagenes: [ULID_2, ULID_2] }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(400);

    // POST con campo extra (strict) -> 400
    expect(
      (
        await postMensajes(
          new NextRequest(`https://app.ejemplo.com/api/cotizaciones/${ULID_1}/mensajes`, {
            method: "POST",
            headers: { ...headersBase, "Idempotency-Key": UUID_OK },
            body: JSON.stringify({ texto: "hola", extra: true }),
          }),
          { params: Promise.resolve({ id: ULID_1 }) },
        )
      ).status,
    ).toBe(400);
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
