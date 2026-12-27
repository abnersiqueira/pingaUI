import { expect, test } from "@playwright/test";

test("aviso anterior à janela: fechar o aviso não fecha a janela", async ({ page }) => {
  await page.goto("/componentes/toast");
  await page.getByRole("button", { name: "Erro", exact: true }).click();
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Camadas" }).click();
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Dialog" }).click();
  await page.getByRole("button", { name: "Abrir janela" }).click();
  const janela = page.getByRole("dialog");
  await janela.getByLabel("Motivo").fill("Resolvido");
  // Clique por coordenada: o Playwright recusaria o clique interceptado, e a pessoa não.
  const aviso = page.locator('li[data-tone="danger"]');
  const box = (await aviso.getByRole("button", { name: "Fechar", includeHidden: true }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(aviso).toHaveCount(0);
  await expect(janela.getByLabel("Motivo")).toHaveValue("Resolvido");
});

test("Tab sai da tabela depois dos controles da linha ativa", async ({ page }) => {
  await page.goto("/componentes/data-table");
  const grid = page.getByRole("grid", { name: "Com ações", exact: true });
  await grid.getByRole("row").nth(1).focus();
  await page.keyboard.press("Tab");
  await expect(grid.getByRole("row").nth(1).getByRole("button")).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await grid.evaluate(g => g.contains(document.activeElement))).toBe(false);
  await page.keyboard.press("Shift+Tab");
  await expect(grid.getByRole("row").nth(1).getByRole("button")).toBeFocused();
});

test("a linha em foco continua desenhada ao rolar", async ({ page }) => {
  await page.goto("/componentes/data-table");
  const grid = page.getByRole("grid", { name: "Clientes", exact: true });
  await grid.locator('[data-index="1"]').focus();
  await grid.evaluate(g => { g.scrollTop = g.scrollHeight; });
  await expect(grid.locator('[data-index="9999"]')).toBeVisible();
  await expect(grid.locator('[data-index="1"]')).toBeFocused();
});

test("tema claro e densidade compacta", async ({ page }) => {
  await page.goto("/componentes/data-table");
  await page.getByRole("button", { name: "Usar tema claro" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(243, 244, 246)");
  const linha = page.getByRole("grid", { name: "Clientes", exact: true }).getByRole("row").nth(1);
  expect((await linha.boundingBox())!.height).toBe(44);
  await page.getByRole("button", { name: "Densidade compacta" }).click();
  await expect.poll(async () => (await linha.boundingBox())!.height).toBe(36);
});
