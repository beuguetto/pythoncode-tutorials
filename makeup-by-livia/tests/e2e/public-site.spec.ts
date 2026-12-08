import { expect, test } from "@playwright/test";
import { trackErrors } from "./helpers";

test.describe("site público", () => {
  test("mostra a identidade, as seções e os quatro pacotes", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Nunca foi só sobre maquiagem." })).toBeVisible();
    await expect(page.getByText("É sobre pessoas, sentimentos e conexões.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Agende sua experiência" }).first()).toBeVisible();
    for (const h of ["Minha história", "Formação profissional", "Marcas utilizadas", "Portfólio", "Pacotes", "Agendamento", "Perguntas frequentes"]) {
      await expect(page.getByRole("heading", { name: h })).toBeAttached();
    }
    await expect(page.getByText("Prazer, sou Lívia, maquiadora e estudante de Psicologia.")).toBeVisible();
    await expect(page.getByText("VIP Class — Curso de Maquiagem Profissional")).toBeVisible();
    for (const [name, price] of [["Signature", "R$ 70"], ["Signature Beauty", "R$ 110"], ["Exclusive", "R$ 90"], ["Exclusive Beauty", "R$ 130"]]) {
      const row = page.locator("li", { has: page.getByRole("heading", { name, exact: true }) });
      await expect(row).toContainText(price);
    }
    await expect(page.locator("script[type='application/ld+json']")).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("portfólio abre em tela cheia e navega pelo teclado", async ({ page, isMobile }) => {
    await page.goto("/#portfolio");
    const thumbs = page.getByRole("button", { name: /Ampliar foto/ });
    await expect(thumbs).toHaveCount(8);
    await thumbs.first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("1 de 8");
    if (isMobile) await dialog.getByRole("button", { name: "Próxima foto" }).click();
    else await page.keyboard.press("ArrowRight");
    await expect(dialog).toContainText("2 de 8");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("menu móvel abre e leva às seções", async ({ page, isMobile }) => {
    test.skip(!isMobile, "apenas celular");
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Pacotes" }).click();
    await expect(page.getByRole("heading", { name: "Pacotes" })).toBeInViewport();
  });

  test("política de privacidade, robots e sitemap", async ({ page, request }) => {
    await page.goto("/privacidade");
    await expect(page.getByRole("heading", { level: 1, name: "Política de privacidade" })).toBeVisible();
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/agendar");
  });
});
