import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.describe("acesso ao painel", () => {
  test("rotas do painel exigem login", async ({ page, request }) => {
    await page.goto("/admin/clientes");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fclientes/);
    const api = await request.get("/api/admin/notifications/summary");
    expect(api.status()).toBe(401);
  });

  test("senha errada é recusada; login e saída funcionam", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("E-mail").fill("admin@example.com");
    await page.getByLabel("Senha").fill("senha-errada-123");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
    await expect(page.getByLabel("E-mail")).toHaveValue("admin@example.com");

    await login(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const cookies = await page.context().cookies();
    const session = cookies.find((c) => c.name.includes("livia_session"));
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");

    // Celular e tablet usam a barra inferior; "Sair" fica em "Mais"
    const more = page.getByRole("button", { name: "Mais" });
    if (await more.isVisible()) await more.click();
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
