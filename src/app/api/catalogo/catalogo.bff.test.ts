// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cifrarValor } from "@/server/auth/cookies";
import { NOMBRE_COOKIE_SESION_SEGURA } from "@/server/seguridad/cookiesConstantes";
import { POST as ajusteMasivoPost } from "./ajustes-masivos/route";
import { DELETE as borrarMaterialDelete, PUT as actualizarMaterialPut } from "./materiales/[categoria]/[clave]/route";
import { POST as crearMaterialPost } from "./materiales/route";
import { GET as personalGet } from "./personal/route";
import { GET as catalogoGet } from "./route";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

const SECRETO = "12345678901234567890123456789012";
const UUID_VALIDO = "11111111-1111-4111-8111-111111111111";

function stubProduccionConSesion(): string {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
  vi.stubEnv("COGNITO_DOMAIN", "https://auth.ejemplo.com");
  vi.stubEnv("COGNITO_CLIENT_ID", "cli-1");
  vi.stubEnv("COGNITO_ISSUER", "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_x");
  vi.stubEnv("AUTH_SESSION_SECRET", SECRETO);
  vi.stubEnv("APP_BASE_URL", "https://app.ejemplo.com");

  return cifrarValor(
    { accessToken: "jwt-cat", expiresAt: Date.now() + 60_000, modo: "cognito" },
    SECRETO,
  );
}

describe("BFF rutas /api/catalogo/* (T-004, CA-006-07, CA-006-08)", () => {
  it("CA_006_08_TodasLasRutasRespondenPrivateNoStoreYExigenSesion", async () => {
    const cookie = stubProduccionConSesion();
    expect((await personalGet(new NextRequest("https://app.ejemplo.com/api/catalogo/personal"))).status).toBe(401);

    server.use(
      http.get("https://api.ejemplo.com/v1/catalogo", () => HttpResponse.json({ materiales: [] })),
      http.get("https://api.ejemplo.com/v1/catalogo/personal", () =>
        HttpResponse.json({ materiales: [], limites: { propios: 0, maximoPropios: 200 } }),
      ),
      http.post("https://api.ejemplo.com/v1/catalogo/materiales", () =>
        HttpResponse.json({ clave: "claro_8mm" }, { status: 201 }),
      ),
      http.put("https://api.ejemplo.com/v1/catalogo/materiales/vidrio/claro_6mm", () =>
        HttpResponse.json({ clave: "claro_6mm", precioUnitario: 400 }),
      ),
      http.delete("https://api.ejemplo.com/v1/catalogo/materiales/vidrio/claro_6mm", () =>
        new HttpResponse(null, { status: 204 }),
      ),
      http.post("https://api.ejemplo.com/v1/catalogo/ajustes-masivos", ({ request }) => {
        expect(request.headers.get("Idempotency-Key")).toBe(UUID_VALIDO);
        return HttpResponse.json({ categoria: "perfil", porcentaje: 8, actualizados: 5 });
      }),
    );

    const headersSoloCookie = {
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };
    const headersOk = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    // GET no exige Origin (verificarAccesoBff con exigirOrigen=false)
    const rCat = await catalogoGet(
      new NextRequest("https://app.ejemplo.com/api/catalogo", { headers: headersSoloCookie }),
    );
    expect(rCat.status).toBe(200);
    expect(rCat.headers.get("Cache-Control")).toBe("private, no-store");

    const rPers = await personalGet(
      new NextRequest("https://app.ejemplo.com/api/catalogo/personal", { headers: headersSoloCookie }),
    );
    expect(rPers.status).toBe(200);
    expect(rPers.headers.get("Cache-Control")).toBe("private, no-store");

    const rCrear = await crearMaterialPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales", {
        method: "POST",
        headers: headersOk,
        body: JSON.stringify({ categoria: "vidrio", nombre: "Claro 8mm", precioUnitario: 420 }),
      }),
    );
    expect(rCrear.status).toBe(201);
    expect(rCrear.headers.get("Cache-Control")).toBe("private, no-store");

    const rCrearPerfil = await crearMaterialPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales", {
        method: "POST",
        headers: headersOk,
        body: JSON.stringify({
          categoria: "perfil",
          linea: "Eurovent 35",
          acabado: "Natural",
          precioUnitario: 310,
        }),
      }),
    );
    expect(rCrearPerfil.status).toBe(201);

    const rPut = await actualizarMaterialPut(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/vidrio/claro_6mm", {
        method: "PUT",
        headers: headersOk,
        body: JSON.stringify({ precioUnitario: 400 }),
      }),
      { params: Promise.resolve({ categoria: "vidrio", clave: "claro_6mm" }) },
    );
    expect(rPut.status).toBe(200);
    expect(rPut.headers.get("Cache-Control")).toBe("private, no-store");

    const rDel = await borrarMaterialDelete(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/vidrio/claro_6mm", {
        method: "DELETE",
        headers: headersOk,
      }),
      { params: Promise.resolve({ categoria: "vidrio", clave: "claro_6mm" }) },
    );
    expect(rDel.status).toBe(204);
    expect(rDel.headers.get("Cache-Control")).toBe("private, no-store");

    const rAjuste = await ajusteMasivoPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/ajustes-masivos", {
        method: "POST",
        headers: { ...headersOk, "Idempotency-Key": `  ${UUID_VALIDO}  ` },
        body: JSON.stringify({ categoria: "perfil", porcentaje: 8 }),
      }),
    );
    expect(rAjuste.status).toBe(200);
    expect(rAjuste.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("CA_006_07_RechazaOrigenAjeno403_CuerpoInvalido400_ClaveMayusculasY2KBPlus1SinLlamarAlBack", async () => {
    const cookie = stubProduccionConSesion();
    const headersOk = {
      origin: "https://app.ejemplo.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };
    const headersAjeno = {
      origin: "https://evil.com",
      cookie: `${NOMBRE_COOKIE_SESION_SEGURA}=${cookie}`,
    };

    // Origin ajeno -> 403 en todas las mutaciones (MSW sin handlers falla si llamara al back)
    expect(
      (
        await crearMaterialPost(
          new NextRequest("https://app.ejemplo.com/api/catalogo/materiales", {
            method: "POST",
            headers: headersAjeno,
            body: "{}",
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await actualizarMaterialPut(
          new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/vidrio/claro_6mm", {
            method: "PUT",
            headers: headersAjeno,
            body: "{}",
          }),
          { params: Promise.resolve({ categoria: "vidrio", clave: "claro_6mm" }) },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await borrarMaterialDelete(
          new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/vidrio/claro_6mm", {
            method: "DELETE",
            headers: headersAjeno,
          }),
          { params: Promise.resolve({ categoria: "vidrio", clave: "claro_6mm" }) },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await ajusteMasivoPost(
          new NextRequest("https://app.ejemplo.com/api/catalogo/ajustes-masivos", {
            method: "POST",
            headers: { ...headersAjeno, "Idempotency-Key": UUID_VALIDO },
            body: "{}",
          }),
        )
      ).status,
    ).toBe(403);

    // JSON malformado en POST /materiales -> 400 con codigo PARAMETROS_INVALIDOS
    const rCrearJsonMalo = await crearMaterialPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales", {
        method: "POST",
        headers: headersOk,
        body: "{malformed",
      }),
    );
    expect(rCrearJsonMalo.status).toBe(400);
    expect(await rCrearJsonMalo.json()).toMatchObject({ codigo: "PARAMETROS_INVALIDOS" });

    // mano_obra devuelve CATEGORIA_NO_PERMITIDA en el cuerpo JSON
    const rCrearManoObra = await crearMaterialPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales", {
        method: "POST",
        headers: headersOk,
        body: JSON.stringify({ categoria: "mano_obra", nombre: "Armado", precioUnitario: 100 }),
      }),
    );
    expect(rCrearManoObra.status).toBe(400);
    expect(rCrearManoObra.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await rCrearManoObra.json()).toEqual({
      codigo: "CATEGORIA_NO_PERMITIDA",
      mensaje: "No es posible crear materiales en la categoría de mano de obra.",
    });

    // Campo desconocido, vidrio sin nombre, perfil sin acabado, > 2 KB
    const casosCrearInvalidos = [
      JSON.stringify({ categoria: "vidrio", nombre: "Claro", precioUnitario: 100, extra: 1 }),
      JSON.stringify({ categoria: "vidrio", precioUnitario: 100 }),
      JSON.stringify({ categoria: "vidrio", nombre: "<script>", precioUnitario: 100 }),
      JSON.stringify({ categoria: "perfil", linea: "Eurovent", precioUnitario: 100 }),
      JSON.stringify({ categoria: "vidrio", nombre: "Claro", precioUnitario: 10.001 }),
      `{"categoria":"vidrio","nombre":"${"a".repeat(2050)}","precioUnitario":100}`,
    ];
    for (const body of casosCrearInvalidos) {
      const r = await crearMaterialPost(
        new NextRequest("https://app.ejemplo.com/api/catalogo/materiales", {
          method: "POST",
          headers: headersOk,
          body,
        }),
      );
      expect(r.status).toBe(400);
      expect(r.headers.get("Cache-Control")).toBe("private, no-store");
      expect(await r.json()).toMatchObject({ codigo: "PARAMETROS_INVALIDOS" });
    }

    // Categoría inválida o clave con mayúsculas -> 400 en PUT y DELETE con cuerpo y Cache-Control
    const rPutCatInvalida = await actualizarMaterialPut(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/otra/claro_6mm", {
        method: "PUT",
        headers: headersOk,
        body: JSON.stringify({ activo: false }),
      }),
      { params: Promise.resolve({ categoria: "otra", clave: "claro_6mm" }) },
    );
    expect(rPutCatInvalida.status).toBe(400);
    expect(rPutCatInvalida.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await rPutCatInvalida.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "La categoría o la clave del material no son válidas.",
    });

    const rPutJsonMalo = await actualizarMaterialPut(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/vidrio/claro_6mm", {
        method: "PUT",
        headers: headersOk,
        body: "{invalido",
      }),
      { params: Promise.resolve({ categoria: "vidrio", clave: "claro_6mm" }) },
    );
    expect(rPutJsonMalo.status).toBe(400);
    expect(await rPutJsonMalo.json()).toMatchObject({ codigo: "PARAMETROS_INVALIDOS" });

    const rDelClaveInvalida = await borrarMaterialDelete(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/vidrio/ABC", {
        method: "DELETE",
        headers: headersOk,
      }),
      { params: Promise.resolve({ categoria: "vidrio", clave: "ABC" }) },
    );
    expect(rDelClaveInvalida.status).toBe(400);
    expect(rDelClaveInvalida.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await rDelClaveInvalida.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "La categoría o la clave del material no son válidas.",
    });

    const rPutVacio = await actualizarMaterialPut(
      new NextRequest("https://app.ejemplo.com/api/catalogo/materiales/vidrio/claro_6mm", {
        method: "PUT",
        headers: headersOk,
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ categoria: "vidrio", clave: "claro_6mm" }) },
    );
    expect(rPutVacio.status).toBe(400);
    expect(rPutVacio.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await rPutVacio.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los datos para actualizar el material no son válidos.",
    });

    // Ajuste masivo sin Idempotency-Key, con UUID inválido, JSON malformado o porcentaje 0 / fuera de rango
    const rAjusteSinIdemp = await ajusteMasivoPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/ajustes-masivos", {
        method: "POST",
        headers: headersOk,
        body: JSON.stringify({ categoria: "perfil", porcentaje: 8 }),
      }),
    );
    expect(rAjusteSinIdemp.status).toBe(400);
    expect(rAjusteSinIdemp.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await rAjusteSinIdemp.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Falta un encabezado Idempotency-Key válido.",
    });

    const rAjusteIdempMalo = await ajusteMasivoPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/ajustes-masivos", {
        method: "POST",
        headers: { ...headersOk, "Idempotency-Key": "no-uuid" },
        body: JSON.stringify({ categoria: "perfil", porcentaje: 8 }),
      }),
    );
    expect(rAjusteIdempMalo.status).toBe(400);
    expect(await rAjusteIdempMalo.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Falta un encabezado Idempotency-Key válido.",
    });

    const rAjusteJsonMalo = await ajusteMasivoPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/ajustes-masivos", {
        method: "POST",
        headers: { ...headersOk, "Idempotency-Key": UUID_VALIDO },
        body: "{invalido",
      }),
    );
    expect(rAjusteJsonMalo.status).toBe(400);
    expect(await rAjusteJsonMalo.json()).toMatchObject({ codigo: "PARAMETROS_INVALIDOS" });

    const rAjusteCero = await ajusteMasivoPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/ajustes-masivos", {
        method: "POST",
        headers: { ...headersOk, "Idempotency-Key": UUID_VALIDO },
        body: JSON.stringify({ categoria: "perfil", porcentaje: 0 }),
      }),
    );
    expect(rAjusteCero.status).toBe(400);
    expect(rAjusteCero.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await rAjusteCero.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los parámetros del ajuste masivo no son válidos.",
    });

    const rAjusteRango = await ajusteMasivoPost(
      new NextRequest("https://app.ejemplo.com/api/catalogo/ajustes-masivos", {
        method: "POST",
        headers: { ...headersOk, "Idempotency-Key": UUID_VALIDO },
        body: JSON.stringify({ categoria: "perfil", porcentaje: 100.01 }),
      }),
    );
    expect(rAjusteRango.status).toBe(400);
    expect(await rAjusteRango.json()).toEqual({
      codigo: "PARAMETROS_INVALIDOS",
      mensaje: "Los parámetros del ajuste masivo no son válidos.",
    });
  });
});
