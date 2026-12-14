import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("la portada abre sin sesión y permite elegir cómo empezar", async ({ page }) => {
  test.skip(!process.env.SMOKE_BASE_URL, "Requiere SMOKE_BASE_URL");

  const respuesta = await page.goto("/");
  expect(respuesta?.status()).toBe(200);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Cotiza tus trabajos de aluminio");
  await expect(page.getByRole("link", { name: "Empezar a cotizar" }).first()).toHaveAttribute("href", "/cotizar");
  await expect(page.getByRole("link", { name: "Mis cotizaciones" })).toHaveAttribute("href", "/cotizaciones");
  await expect(page.getByRole("img", { name: /ventana corrediza de aluminio/i })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));

  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(violations).toEqual([]);
});
