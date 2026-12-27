import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

// Sem célula escolhida, a grade não usa a cor de destaque.
provarCondicoes("data-grid", { preparar: async palco => { await palco.locator(`[data-index="1"] [data-c="1"]`).first().click(); await palco.page().keyboard.press("Shift+ArrowDown"); } });

const grade = async (page: Page, exemplo = 0) => {
  const palco = await abrir(page, "data-grid", exemplo), g = palco.getByRole("grid").first();
  await expect(g).toBeVisible();
  return { palco, g, cel: (r: number, c: number) => g.locator(`[data-index="${r}"] [data-c="${c}"]`) };
};

test("teclado: anda, edita, valida e desfaz", async ({ page }) => {
  const { g, cel } = await grade(page, 1);
  await cel(0, 0).click();
  await page.keyboard.press("ArrowDown");
  await expect(cel(1, 0)).toBeFocused();
  await page.keyboard.type("Café da manhã");
  await expect(cel(1, 0).locator("textarea")).toHaveValue("Café da manhã");
  await page.keyboard.press("Tab");
  await expect(cel(1, 0)).toHaveText("Café da manhã");
  await expect(cel(1, 1)).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.type("1.234,5");
  await page.keyboard.press("Enter");
  await expect(cel(1, 2)).toHaveText("R$ 1.234,50");
  await expect(cel(2, 2)).toBeFocused();
  await page.keyboard.type("abc");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Digite um valor, como 1.234,56")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cel(2, 2)).toBeFocused();
  await page.keyboard.press("Control+z");
  await expect(cel(1, 2)).toHaveText("R$ 5,70");
  await page.keyboard.press("Control+z");
  await expect(cel(1, 0)).toHaveText("Arroz integral 2");
  expect(await g.locator('[role="gridcell"][tabindex="0"]').count()).toBe(1);
});

test("Esc e Tab saem da grade; a largura muda pela divisa", async ({ page, browserName }) => {
  const { palco, g, cel } = await grade(page);
  await cel(0, 0).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+Tab");
  const divisa = g.getByRole("separator", { name: "Largura de Empresa" });
  await expect(divisa).toBeFocused();
  const antes = (await cel(0, 0).boundingBox())!.width;
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await cel(0, 0).boundingBox())!.width).toBeCloseTo(antes + 8, 0);
  const q = (await divisa.boundingBox())!;
  await page.mouse.move(q.x + q.width / 2, q.y + 10);
  await page.mouse.down();
  await page.mouse.move(q.x + q.width / 2 + 40, q.y + 10, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await cel(0, 0).boundingBox())!.width).toBeCloseTo(antes + 48, 0);
  await cel(1, 0).click();
  await page.keyboard.press("Escape");
  // O Tab do Safari pula botões; com Alt, passa por todos.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(palco.getByRole("button", { name: "Nova linha" })).toBeFocused();
});

test("copiar e colar de verdade, com intervalo e quebra de linha", async ({ page }) => {
  const { palco, cel } = await grade(page, 1);
  await cel(0, 0).click();
  await page.keyboard.type("=1+1");
  await page.keyboard.press("Alt+Enter");
  await page.keyboard.type("fim");
  await page.keyboard.press("Enter");
  await cel(0, 0).click();
  await cel(1, 3).click({ modifiers: ["Shift"] });
  await page.keyboard.press("ControlOrMeta+c");
  await expect(palco.getByRole("status")).toHaveText("8 células copiadas");
  await cel(4, 0).click();
  await page.keyboard.press("ControlOrMeta+v");
  // O código é só leitura: não muda.
  await expect(palco.getByRole("status")).toHaveText("6 células alteradas, 2 ignoradas");
  await expect(cel(4, 0)).toHaveText("=1+1 fim");
  await expect(cel(4, 1)).toHaveText("SKU-00005");
  await expect(cel(4, 2)).toHaveText((await cel(0, 2).textContent())!);
  await expect(cel(5, 3)).toHaveText((await cel(1, 3).textContent())!);
});

test("arrastar marca um intervalo, a alça preenche, e passar da borda rola", async ({ page }) => {
  const { palco, g, cel } = await grade(page, 1);
  const meio = async (l: Locator) => { const q = (await l.boundingBox())!; return [q.x + q.width / 2, q.y + q.height / 2] as const; };
  await page.mouse.move(...await meio(cel(1, 2)));
  await page.mouse.down();
  await page.mouse.move(...await meio(cel(2, 3)), { steps: 5 });
  await expect(palco.getByRole("status")).toHaveText("4 células selecionadas");
  await page.mouse.up();
  const valores = await Promise.all([[1, 2], [1, 3], [2, 2], [2, 3]].map(([r, c]) => cel(r!, c!).textContent()));
  const alca = g.locator("[data-alca]"), q = (await alca.boundingBox())!;
  await page.mouse.move(q.x + q.width - 3, q.y + q.height - 3);
  await page.mouse.down();
  await page.mouse.move(...await meio(cel(6, 3)), { steps: 6 });
  await expect(g.locator("[data-previa]")).toHaveCount(8);
  await page.mouse.up();
  expect(await Promise.all([[5, 2], [5, 3], [6, 2], [6, 3]].map(([r, c]) => cel(r!, c!).textContent()))).toEqual(valores);
  await expect(palco.getByRole("status")).toHaveText("8 células alteradas");
  await page.mouse.move(...await meio(cel(3, 3)));
  await page.mouse.down();
  const caixa = (await g.boundingBox())!;
  await page.mouse.move(caixa.x + 300, caixa.y + caixa.height + 30, { steps: 4 });
  await expect.poll(() => g.evaluate(el => el.scrollTop)).toBeGreaterThan(100);
  await page.mouse.up();
});

test("a escolha abre a lista fora da área que rola", async ({ page }) => {
  const { cel } = await grade(page);
  await cel(9, 1).scrollIntoViewIfNeeded();
  await cel(9, 1).dblclick();
  await expect(page.getByRole("listbox", { name: "Etapa" }).getByRole("option")).toHaveCount(6);
  await page.getByRole("listbox", { name: "Etapa" }).getByRole("option", { name: "Ganho" }).click();
  await expect(cel(9, 1)).toHaveText("Ganho");
  await expect(cel(9, 1)).toBeFocused();
  await expect(cel(9, 1)).not.toHaveAttribute("data-nota", /./);
});

test("falha: guarda o digitado e repete", async ({ page }) => {
  const { palco, cel } = await grade(page, 2);
  await cel(2, 1).click();
  await page.keyboard.type("9500");
  await page.keyboard.press("Enter");
  await expect(cel(2, 1)).toHaveAttribute("data-nota", "error");
  await expect(cel(2, 1)).toHaveText("R$ 9.500,00");
  await palco.getByRole("button", { name: "Tentar de novo" }).first().click();
  await expect(palco.getByRole("status").first()).toHaveText("Alterações salvas");
  await expect(cel(2, 1)).toHaveText("R$ 9.500,00");
});

test("Esc no editor não fecha a janela em volta nem vaza para a página", async ({ page }) => {
  const { cel } = await grade(page);
  await page.evaluate(() => addEventListener("keydown", e => { if (e.key === "Escape") document.body.dataset.esc = "sim"; }));
  await cel(0, 0).dblclick();
  await page.keyboard.press("Escape");
  await expect(cel(0, 0)).toBeFocused();
  expect(await page.evaluate(() => document.body.dataset.esc)).toBeUndefined();
});

test.describe("no toque, em 360 px", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });
  test("tocar escolhe, tocar de novo edita; a página não rola de lado", async ({ page }) => {
    const { g, cel } = await grade(page);
    await cel(0, 0).tap();
    await expect(cel(0, 0)).toBeFocused();
    await expect(g.locator("textarea")).toHaveCount(0);
    await cel(0, 0).tap();
    await expect(cel(0, 0).locator("textarea")).toBeFocused();
    await cel(1, 0).tap();
    await expect(cel(1, 0)).toBeFocused();
    await expect(g.locator("textarea")).toHaveCount(0);
    await g.evaluate(el => { el.scrollLeft = 300; });
    await expect.poll(() => cel(1, 0).evaluate(el => el.getBoundingClientRect().left - el.closest('[role="grid"]')!.getBoundingClientRect().left)).toBeLessThan(2);
    expect((await cel(1, 0).boundingBox())!.width).toBeLessThan(180);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await g.evaluate(el => el.scrollWidth - el.clientWidth)).toBeGreaterThan(300);
  });
  test("ponteiro grosso: linhas e botões com 44 px, e sem folga a mais na rolagem", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "só o Chromium simula o ponteiro do celular");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
    const { palco, g, cel } = await grade(page, 1);
    expect((await cel(0, 0).boundingBox())!.height).toBeGreaterThanOrEqual(43);
    await cel(0, 2).tap();
    expect((await g.locator("[data-alca]").boundingBox())!.width).toBe(44);
    expect(await g.evaluate(el => el.scrollWidth - el.querySelector<HTMLElement>('[role="rowgroup"]')!.offsetWidth)).toBe(0);
    await expect(palco.getByRole("grid")).toBeVisible();
  });
});

test("alto contraste: a seleção e a célula ativa têm borda", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "só o Chromium emula o alto contraste");
  await page.emulateMedia({ forcedColors: "active" });
  const { cel } = await grade(page);
  await cel(1, 1).click();
  expect(await cel(1, 1).evaluate(el => getComputedStyle(el, "::after").borderTopWidth)).toBe("2px");
});

test("10.000 × 20: poucas células na página, e a rolagem mostra as linhas certas", async ({ page }) => {
  const { g } = await grade(page, 1);
  expect(await g.getByRole("gridcell").count()).toBeLessThan(450);
  await g.evaluate(el => { el.scrollTop = 160_000; el.scrollLeft = 900; });
  await expect(g.getByText("Mai", { exact: true })).toBeVisible();
  await expect.poll(() => g.evaluate(el => { const q = el.getBoundingClientRect(); return Number((document.elementFromPoint(q.x + 20, q.y + 200)?.closest("[data-index]") as HTMLElement | null)?.dataset.index); })).toBeGreaterThan(4900);
  expect(await g.getByRole("gridcell").count()).toBeLessThan(450);
});
