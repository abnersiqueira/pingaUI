import { expect, test, type Page } from "@playwright/test";

const css = (page: Page, seletor: string, nome: string) => page.locator(seletor).first().evaluate((el, nome) => getComputedStyle(el).getPropertyValue(nome), nome);

test("PingaTheme muda cor e forma só no trecho, nos dois temas", async ({ page }) => {
  await page.goto("/tema");
  const botoes = page.locator("#trecho ~ * .palco-area button, #trecho .palco-area button");
  const ler = (i: number) => botoes.nth(i).evaluate(el => { const s = getComputedStyle(el); return [s.backgroundColor, s.borderTopLeftRadius]; });
  for (const tema of ["dark", "light"]) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
    await page.waitForTimeout(300);
    expect(await ler(0)).toEqual(["rgb(32, 103, 218)", "12px"]);
    expect(await ler(1)).toEqual(["rgb(255, 90, 0)", "0px"]);
    expect(await ler(2)).toEqual(["rgb(122, 72, 240)", "20.4px"]);
  }
});

test("a forma alcança os componentes que já existiam, e a padrão não muda nada", async ({ page }) => {
  for (const [slug, seletor, padrao, redondo] of [["button", ".palco-area button", "12px", "20.4px"], ["card", ".palco-area article, .palco-area > *", null, null], ["kanban", ".palco-area li", "12px", "20.4px"]] as const) {
    await page.goto(`/componentes/${slug}`);
    const antes = await css(page, seletor, "border-top-left-radius");
    if (padrao) expect(antes, slug).toBe(padrao);
    await page.evaluate(() => { document.documentElement.dataset.shape = "round"; });
    await expect.poll(() => css(page, seletor, "border-top-left-radius"), slug).toBe(redondo ?? `${Number.parseFloat(antes) * 1.7}px`);
    await page.evaluate(() => { document.documentElement.dataset.shape = "square"; });
    await expect.poll(() => css(page, seletor, "border-top-left-radius"), slug).toBe("0px");
  }
});

test("a cor que o sistema definiu no :root continua valendo com data-accent=blue", async ({ page }) => {
  await page.goto("/componentes/button");
  await page.evaluate(() => { document.head.insertAdjacentHTML("afterbegin", ""); document.head.insertAdjacentHTML("beforeend", "<style>:root{--g-action:#5b2be0}</style>"); document.documentElement.dataset.accent = "blue"; });
  await expect.poll(() => css(page, ".palco-area button", "background-color")).toBe("rgb(91, 43, 224)");
});

test("a página Tema troca forma e cor da marca", async ({ page }) => {
  await page.goto("/tema");
  await page.getByRole("radio", { name: "Reta" }).check();
  await page.getByLabel("Cor da sua marca").fill("#008060");
  await expect(page.locator("html")).toHaveAttribute("data-accent", "custom");
  await expect(page.locator("html")).toHaveAttribute("data-shape", "square");
  await expect.poll(() => css(page, ".palco-area button", "background-color")).toBe("rgb(0, 128, 96)");
});
