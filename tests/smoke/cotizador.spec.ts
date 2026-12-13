import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const smokeUrl = process.env.SMOKE_BASE_URL;

test.describe("Smoke post-despliegue", () => {
  test.skip(!smokeUrl, "SMOKE_BASE_URL no está definida; las pruebas de smoke corren tras el despliegue.");

  test("carga /cotizar con encabezados de seguridad, sin scroll horizontal y sin violaciones axe", async ({
    page,
  }) => {
    const respuesta = await page.goto("/cotizar");
    expect(respuesta).not.toBeNull();
    expect(respuesta?.status()).toBeLessThan(400);

    const headers = respuesta?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBeDefined();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
});
