import { expect, test } from "@playwright/test";
import { trackErrors } from "./helpers";

test.describe("agendamento online", () => {
  test("solicitação completa a domicílio, com validações", async ({ page }, info) => {
    const errors = trackErrors(page);
    await page.goto("/agendar?pacote=exclusive-beauty");
    await expect(page.getByRole("heading", { name: "Escolha a data e o horário" })).toBeVisible();

    const days = page.locator("button[aria-pressed]:not([disabled])");
    await expect(days.first()).toBeVisible();
    // cada projeto usa uma data diferente para não competir pelo mesmo horário
    await days.nth(Math.min(info.project.name === "desktop" ? 3 : info.project.name === "mobile" ? 4 : 5, (await days.count()) - 1)).click();
    const slot = page.locator("label:has(input[name=minutes-choice])").first();
    await expect(slot).toBeVisible();
    await slot.click();
    await page.getByRole("button", { name: "Continuar" }).click();

    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("Informe seu nome.")).toBeVisible();

    await page.getByLabel("Seu nome").fill(`E2E ${info.project.name}`);
    await page.getByLabel("Telefone (WhatsApp)").fill(`119${String(Date.now()).slice(-8)}`);
    await page.getByLabel("Ocasião do evento").fill("Casamento");
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByText("Informe o endereço completo")).toBeVisible();
    await page.getByLabel("Endereço do atendimento").fill("Rua das Flores, 100 - Centro");
    await page.getByRole("button", { name: "Continuar" }).click();

    await expect(page.getByRole("heading", { name: "Revise sua solicitação" })).toBeVisible();
    await expect(page.getByText("R$ 130,00")).toBeVisible();
    await page.getByRole("button", { name: "Enviar solicitação" }).click();
    await expect(page.getByText("É preciso aceitar a política de privacidade")).toBeVisible();
    await page.getByLabel(/Li e aceito a/).check();
    await page.getByRole("button", { name: "Enviar solicitação" }).click();

    await expect(page.getByRole("heading", { name: "Sua solicitação foi registrada." })).toBeVisible();
    await expect(page.getByText("Este ainda não é um agendamento confirmado.")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("API não aceita data inválida nem pacote inexistente", async ({ request }) => {
    expect((await request.get("/api/booking/slots?package=nao-existe&date=2026-01-01")).status()).toBe(404);
    expect((await request.get("/api/booking/slots?package=x&date=31-12-2026")).status()).toBe(400);
  });
});
