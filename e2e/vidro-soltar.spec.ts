import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";
import { semDesfoque } from "./apoio/desfoque";
import { terminar } from "./apoio/tempo";

const CALCULADORA = 2, PEDIDOS = 4;
const painel = (page: Page) => page.getByRole("dialog", { name: "Desconto" });
const caixa = async (l: Locator) => { const r = (await l.boundingBox())!; return { ...r, right: r.x + r.width, bottom: r.y + r.height }; };
/** O WebKit do contêiner trava quadros com desfoque na página. */
test.beforeEach(async ({ page, browserName }) => { if (browserName === "webkit") await semDesfoque(page); });

async function soltar(page: Page) {
  const palco = await abrir(page, "popover", CALCULADORA);
  await palco.scrollIntoViewIfNeeded();
  await palco.getByRole("button", { name: "Calcular desconto" }).click();
  await expect(painel(page)).toBeVisible();
  await terminar(page);
  return { palco, area: palco.locator("> div").first(), painel: painel(page) };
}
const fixar = async (page: Page) => { await page.getByRole("button", { name: "Fixar na página" }).click(); await terminar(page); };
const alca = (page: Page) => page.getByRole("button", { name: "Mover com as setas" });
/** Espera dois quadros: a peça segue a página por evento, e o evento chega no quadro. */
const quadro = (page: Page) => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

test.describe("Popover que vira painel", () => {
  test("fixar parte de onde está, sem mexer no rascunho, na rolagem nem na largura", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 420 });
    const { painel } = await soltar(page);
    await painel.getByLabel("Valor do pedido").fill("2500");
    const corpo = painel.locator("> div").first();
    await corpo.evaluate(el => { el.append(Object.assign(document.createElement("div"), { style: "height:600px" })); el.scrollTop = 90; });
    await quadro(page);
    const antes = await caixa(painel);
    // O Radix abriu a caixa do conteúdo com a altura que sobrava.
    await page.getByRole("button", { name: "Fixar na página" }).click();
    await terminar(page);
    const depois = await caixa(painel);
    expect(Math.abs(depois.x - antes.x)).toBeLessThanOrEqual(1);
    expect(depois.width).toBe(antes.width);
    expect(depois.width).toBe(320);
    expect(await corpo.evaluate(el => el.scrollTop)).toBe(90);
    await expect(painel.getByLabel("Valor do pedido")).toHaveValue("2.500,00");
  });

  test("arrastar não seleciona texto, não sai do contêiner, e Esc devolve ao lugar sem fechar", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    const { palco, painel, area } = await soltar(page);
    await fixar(page);
    const antes = await caixa(painel), limite = await caixa(area), marcado = () => page.evaluate(() => getSelection()!.toString());
    // O campo chega com o valor marcado, ao abrir.
    await page.evaluate(() => { getSelection()!.removeAllRanges(); });
    await painel.locator("input").first().evaluate((el: HTMLInputElement) => el.setSelectionRange(0, 0));
    await palco.getByRole("button", { name: "Calcular desconto" }).focus();
    await page.mouse.move(antes.x + 40, antes.y + 20);
    await page.mouse.down();
    await page.mouse.move(antes.x + 90, antes.y + 60, { steps: 5 });
    const meio = await caixa(painel);
    expect([Math.round(meio.x - antes.x), Math.round(meio.y - antes.y)]).toEqual([50, 40]);
    for (const [x, y] of [[4000, 4000], [-4000, -4000]] as const) {
      await page.mouse.move(x < 0 ? 1 : 1279, y < 0 ? 1 : 999, { steps: 4 });
      const r = await caixa(painel);
      // O painel para em pixel inteiro, e a página pode começar em fração.
      expect(r.x).toBeGreaterThan(limite.x - .5);
      expect(r.y).toBeGreaterThan(limite.y - .5);
      expect(r.right).toBeLessThanOrEqual(limite.right);
      expect(r.bottom).toBeLessThanOrEqual(limite.bottom);
    }
    expect(await marcado()).toBe("");
    await page.keyboard.press("Escape");
    const volta = await caixa(painel);
    expect([Math.round(volta.x), Math.round(volta.y)]).toEqual([Math.round(antes.x), Math.round(antes.y)]);
    await page.mouse.up();
    await expect(painel).toHaveAttribute("data-state", "open");
  });

  test("o painel fixado segue o tema da pessoa", async ({ page }) => {
    const { painel } = await soltar(page);
    await fixar(page);
    const ler = () => painel.evaluate(el => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.backgroundColor]; });
    const antes = await ler();
    await page.evaluate(() => { const d = document.documentElement.dataset; d.shape = "square"; d.theme = getComputedStyle(document.documentElement).colorScheme.includes("dark") ? "light" : "dark"; });
    await page.waitForTimeout(400);
    const depois = await ler();
    expect(depois[0]).toBe("0px");
    expect(depois[1]).not.toBe(antes[1]);
  });

  test("setas movem 8, com Shift 32; a tabela continua usável e o painel recebe o valor dela", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    const { palco, painel } = await soltar(page);
    await page.getByRole("button", { name: "Fixar na página" }).focus();
    await page.keyboard.press("Enter");
    await expect(alca(page)).toBeFocused();
    await terminar(page);
    const antes = await caixa(painel);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+ArrowDown");
    const depois = await caixa(painel);
    expect([Math.round(depois.x - antes.x), Math.round(depois.y - antes.y)]).toEqual([8, 32]);
    await palco.getByRole("button", { name: /pedido 1044/ }).click();
    await expect(painel.getByLabel("Valor do pedido")).toHaveValue("1.954,00");
    await page.keyboard.press("Escape");
    await expect(painel).toBeVisible();
    await palco.getByRole("button", { name: "Calcular desconto" }).click();
    await expect(painel).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(painel).toHaveCount(0);
    await expect(palco.getByRole("button", { name: "Calcular desconto" })).toBeFocused();
  });

  test("em tela estreita vai para o pé, sem alça, na largura da tela e até metade da altura", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { painel } = await soltar(page);
    await fixar(page);
    const r = await caixa(painel);
    expect([r.x, r.width, Math.round(844 - r.bottom)]).toEqual([8, 374, 8]);
    expect(r.height).toBeLessThanOrEqual(422);
    await expect(alca(page)).toBeHidden();
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")))).toBe(true);
    const publicado = () => page.evaluate(() => document.documentElement.style.getPropertyValue("--g-pin-bottom"));
    expect(Number.parseFloat(await publicado())).toBeGreaterThan(r.height);
    await page.evaluate(() => document.documentElement.style.setProperty("--g-bottom-bar", "60px"));
    await expect.poll(async () => Math.round(844 - (await caixa(painel)).bottom)).toBe(68);
    await page.evaluate(() => scrollBy({ top: 500, behavior: "instant" }));
    await quadro(page);
    expect(Math.round(844 - (await caixa(painel)).bottom)).toBe(68);
    await page.getByRole("button", { name: "Fechar", exact: true }).click();
    await expect(painel).toHaveCount(0);
    expect(await publicado()).toBe("");
  });
});

test.describe("Dialog com a origem acesa", () => {
  const excluir = (palco: Locator, n: number) => palco.getByRole("button", { name: `Excluir pedido ${n}` });
  const janela = (page: Page) => page.getByRole("dialog", { name: "Excluir este pedido?" });
  const furo = (page: Page) => page.evaluate(() => {
    const el = document.querySelector<HTMLElement>("[data-lit] > i");
    if (!el) return null;
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left, top, width, height].map(Math.round);
  });
  /** Com 4 px de folga, sem sair da área que rola: a luz não vaza para fora da tabela. */
  const emVolta = (linha: Locator) => linha.evaluate(el => {
    let caixa = el.parentElement!;
    while (getComputedStyle(caixa).overflow === "visible") caixa = caixa.parentElement!;
    const r = el.getBoundingClientRect(), c = caixa.getBoundingClientRect(), x = Math.max(r.left - 4, c.left), y = Math.max(r.top - 4, c.top);
    return [x, y, Math.min(r.right + 4, c.right) - x, Math.min(r.bottom + 4, c.bottom) - y].map(Math.round);
  });

  for (const [largura, altura] of [[1440, 900], [390, 844]] as const) test(`${largura}: acende a linha certa, com folga de 4 sem vazar da tabela, sem a janela em cima`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: altura });
    const palco = await abrir(page, "dialog", PEDIDOS);
    for (const n of [1042, 1044, 1047]) {
      await excluir(palco, n).click();
      await terminar(page);
      const linha = palco.locator("[role=row]").filter({ has: page.locator(`[aria-label="Excluir pedido ${n}"]`) });
      expect(await furo(page), String(n)).toEqual(await emVolta(linha));
      const j = await caixa(janela(page)), l = await caixa(linha);
      expect(j.y >= l.bottom || j.bottom <= l.y, String(n)).toBe(true);
      expect(j.y).toBeGreaterThanOrEqual(16);
      expect(j.bottom).toBeLessThanOrEqual(altura - 16);
      await page.keyboard.press("Escape");
      await expect(janela(page)).toHaveCount(0);
    }
  });

  test("alto contraste: véu comum, sem furo", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const palco = await abrir(page, "dialog", PEDIDOS);
    test.skip(!await page.evaluate(() => matchMedia("(forced-colors: active)").matches), "o motor não emula");
    await excluir(palco, 1043).click();
    await expect(page.locator("[data-state=open] > i")).toHaveCSS("display", "none");
    expect(await page.locator('[class*="_veu_"]').evaluate(el => getComputedStyle(el).backgroundColor)).not.toMatch(/, 0\)$/);
  });
});

provarCondicoes("popover", { exemplo: CALCULADORA, preparar: async () => test.skip(true, "a cor e a forma do painel são provadas acima: ele mora fora do palco") });
