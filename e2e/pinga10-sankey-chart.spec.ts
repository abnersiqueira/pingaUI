import { expect, test, type Locator } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

provarCondicoes("sankey-chart");

const detalhe = (g: Locator) => g.locator("p").first();
const caixas = (g: Locator, seletor: string) => g.locator(seletor).evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { nome: el.textContent ?? "", x: r.x, y: r.y, r: r.right, b: r.bottom }; }));

test("teclado: nós, ligações e escolha, sem perder o foco; a barra de espaço no botão da tabela não escolhe nada", async ({ page }) => {
  const palco = await abrir(page, "sankey-chart"), g = palco.locator("section"), area = palco.getByRole("group");
  await area.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(g.getByRole("status")).toContainText("1.310 conversas, De WhatsApp para IA");
  await page.keyboard.press("Enter");
  await expect(g.getByRole("status")).toContainText("Fixado");
  await expect(area).toBeFocused();
  await page.keyboard.press("Enter");
  await palco.getByRole("button", { name: "Ver em tabela" }).focus();
  await page.keyboard.press("Space");
  await expect(palco.getByRole("table")).toBeVisible();
  await expect(palco.getByRole("row")).toHaveCount(15);
});

for (const exemplo of [0, 4]) test(`nomes não se sobrepõem de 320 a 1440 px, exemplo ${exemplo + 1}`, async ({ page }) => {
  const palco = await abrir(page, "sankey-chart", exemplo);
  for (const largura of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width: largura, height: 900 });
    // Espera o desenho acompanhar a largura nova.
    await expect.poll(() => palco.getByRole("group").evaluate(el => el.firstElementChild!.getBoundingClientRect().width - el.clientWidth)).toBeGreaterThanOrEqual(-0.5);
    const nomes = await caixas(palco, "span[data-lado]");
    expect(nomes.length).toBeGreaterThan(5);
    const juntos = nomes.flatMap((a, i) => nomes.slice(i + 1).filter(b => Math.min(a.r, b.r) - Math.max(a.x, b.x) > 1 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 1).map(b => `${a.nome} | ${b.nome}`));
    expect(juntos, `${largura} px`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("no celular, o fluxo desce quando as camadas não cabem, e o que rola segue o teclado", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const nos = async (exemplo: number) => { const palco = await abrir(page, "sankey-chart", exemplo); return { palco, no: await palco.locator("[data-no]").first().boundingBox() }; };
  const cinco = await nos(2);
  expect(cinco.no!.width).toBeGreaterThan(cinco.no!.height);
  const denso = await nos(4), area = denso.palco.getByRole("group");
  expect(denso.no!.height).toBeGreaterThan(denso.no!.width);
  expect(await area.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await area.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("End");
  await expect.poll(() => area.evaluate(el => el.scrollLeft)).toBeGreaterThan(100);
});

test("toque: escolher mantém o caminho depois que o dedo sai", async ({ browser, browserName }) => {
  test.skip(browserName === "firefox", "o Firefox do Playwright não emula toque");
  const contexto = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true });
  const page = await contexto.newPage(), palco = await abrir(page, "sankey-chart");
  await palco.getByText("Instagram").tap();
  await expect(detalhe(palco)).toHaveText("Fixado. Instagram, 16% do total");
  await contexto.close();
});

test("alto contraste e movimento reduzido: nomes legíveis e faixas à vista", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "só o Chromium emula alto contraste");
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const palco = await abrir(page, "sankey-chart");
  await palco.getByText("Site").hover();
  expect(await palco.locator("path[data-l]").first().evaluate(el => getComputedStyle(el).fill)).toMatch(/^(rgb|ok|color)/);
  await palco.screenshot({ path: "test-results/sankey-alto-contraste.png" });
});
