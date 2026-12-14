import { expect, test } from "@playwright/test";

const smokeUrl = process.env.SMOKE_BASE_URL;

test.describe("Conversación, imágenes y dictado (Spec 008)", () => {
  test.skip(
    !smokeUrl,
    "SMOKE_BASE_URL no está definida; las pruebas de smoke corren tras el despliegue.",
  );

  test("CA-008-10: Permissions-Policy habilita microphone=(self) solo en cotización y CSP incluye img-src blob:", async ({
    request,
  }) => {
    const resCotizar = await request.get("/cotizar", { maxRedirects: 0 });
    expect(resCotizar.headers()["content-security-policy"]).toContain("img-src 'self' data: blob:");
    if (resCotizar.status() === 200) {
      expect(resCotizar.headers()["permissions-policy"]).toContain("microphone=(self)");
    }

    const resPublica = await request.get("/c/token-invalido-008");
    expect(resPublica.headers()["permissions-policy"]).toContain("microphone=()");
    expect(resPublica.headers()["content-security-policy"]).toContain("img-src 'self' data: blob:");
  });
});
