import { expect, test } from "@playwright/test";

test("10.000 linhas: no máximo 60 no DOM, também no fim", async ({ page }) => {
  await page.goto("/componentes/data-table");
  const grid = page.getByRole("grid", { name: "Clientes", exact: true }), rows = grid.getByRole("row");
  await expect(rows.nth(1)).toBeVisible();
  expect(await rows.count()).toBeLessThanOrEqual(60);
  await grid.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(grid.getByText("9999", { exact: false }).first()).toBeVisible();
  expect(await rows.count()).toBeLessThanOrEqual(60);
});

test("fluxo por teclado: ordenar, andar, selecionar", async ({ page }) => {
  await page.goto("/componentes/data-table");
  const grid = page.getByRole("grid", { name: "Clientes", exact: true });
  await grid.getByRole("button", { name: "Nome" }).focus();
  await page.keyboard.press("Enter");
  await expect(grid.getByRole("row").nth(1)).toContainText("Álvaro");
  await grid.getByRole("row").nth(1).focus();
  await page.keyboard.press("End");
  await expect(grid.locator('[data-index="9999"]')).toBeFocused();
  await page.keyboard.press("Space");
  await expect(grid.locator('[data-index="9999"]')).toHaveAttribute("aria-selected", "true");
});

test.describe("em toque", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("o título que ordena tem alvo de 44 px, e o toque não deixa a linha com cor de mouse", async ({ page }) => {
    await page.goto("/componentes/data-table");
    const grid = page.getByRole("grid", { name: "Com ações", exact: true }), titulo = grid.getByRole("button", { name: "Cidade" });
    await titulo.scrollIntoViewIfNeeded();
    const alvo = await titulo.evaluate(el => {
      const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      return [-20, 20].every(d => document.elementFromPoint(x, y + d)?.closest("button") === el) && r.width >= 44;
    });
    expect(alvo).toBe(true);
    const linha = grid.getByRole("row").nth(2), cor = await linha.evaluate(el => getComputedStyle(el).backgroundColor);
    await linha.tap();
    await expect(linha).toHaveCSS("background-color", cor);
  });
  test("fechar da janela e do aviso têm 44 px, e a janela fecha", async ({ page }) => {
    await page.goto("/componentes/toast");
    await page.getByRole("button", { name: "Erro", exact: true }).tap();
    const doAviso = page.locator("li[data-tone]").getByRole("button", { name: "Fechar" });
    await expect.poll(async () => (await doAviso.boundingBox())?.width).toBeCloseTo(44, 0);
    await page.goto("/componentes/dialog");
    await page.getByRole("button", { name: "Abrir janela" }).tap();
    const daJanela = page.getByRole("dialog").getByRole("button", { name: "Fechar", exact: true });
    await expect.poll(async () => (await daJanela.boundingBox())?.width).toBeCloseTo(44, 0);
    await daJanela.tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
  test("dois toques em Fechar, um ao lado do outro, não acionam a página atrás do aviso", async ({ page }) => {
    await page.goto("/componentes/toast");
    await page.getByRole("button", { name: "Erro", exact: true }).tap();
    const aviso = page.locator("li[data-tone]"), fechar = aviso.getByRole("button", { name: "Fechar" });
    await expect(aviso).toBeVisible();
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.addEventListener("click", e => { if (!(e.target as Element).closest("[data-toast-list]")) document.body.dataset.atras = "sim"; }); });
    const c = (await fechar.boundingBox())!;
    await page.touchscreen.tap(c.x + 22, c.y + 22);
    await page.touchscreen.tap(c.x + 14, c.y + 22);
    await expect(aviso).toHaveCount(0);
    expect(await page.evaluate(() => document.body.dataset.atras)).toBeUndefined();
  });

  test("a caixa responde num alvo de 44 px, sem invadir a linha vizinha", async ({ page }) => {
    await page.goto("/componentes/data-table");
    const grid = page.getByRole("grid", { name: "Clientes", exact: true }), caixa = grid.getByRole("row").nth(2).getByRole("checkbox");
    await caixa.scrollIntoViewIfNeeded();
    const { x, y, width, height } = (await caixa.boundingBox())!, cx = x + width / 2, cy = y + height / 2;
    expect(width).toBe(18);
    await page.touchscreen.tap(cx - 19, cy + 19);
    await expect(caixa).toBeChecked();
    await page.touchscreen.tap(cx + 19, cy - 19);
    await expect(caixa).not.toBeChecked();
    await page.touchscreen.tap(cx, cy + 25);
    await expect(caixa).not.toBeChecked();
    await expect(grid.getByRole("row").nth(3).getByRole("checkbox")).toBeChecked();
  });
});

test("o anel de foco de um controle não fica embaixo da linha seguinte, e a linha tem fundo opaco", async ({ page }) => {
  await page.goto("/componentes/data-table");
  const grid = page.getByRole("grid", { name: "Com ações", exact: true }), linha = grid.getByRole("row").nth(1);
  await linha.getByRole("button").focus();
  await expect(linha).toHaveCSS("z-index", "1");
  await expect(linha).toHaveCSS("background-color", /^rgb\(/);
  // Rolada, a linha em foco continua por baixo do cabeçalho.
  // Rolar e olhar no mesmo instante: a página ainda se monta, e o foco escondido sob o cabeçalho volta à vista logo depois.
  await expect.poll(() => grid.evaluate(el => { el.scrollIntoView({ block: "center", behavior: "instant" }); el.scrollTop = 20; const c = el.getBoundingClientRect(); return Boolean(document.elementFromPoint(c.left + 60, c.top + 30)?.closest("[role=row]")?.querySelector("[role=columnheader]")); })).toBe(true);
});

test("em alto contraste, a caixa volta a ser a do sistema", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/componentes/data-table");
  await expect(page.getByRole("grid", { name: "Clientes", exact: true }).getByRole("checkbox").first()).toHaveCSS("appearance", "auto");
});
