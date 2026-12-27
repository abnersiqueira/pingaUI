import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

provarCondicoes("sources", { exemplo: 1 });

const citacoes = (palco: Locator) => palco.locator("p button[aria-haspopup]:visible");
const painel = (page: Page) => page.locator("[role=dialog][popover]");
const focado = (alvo: Locator) => expect(alvo).toBeFocused();
/** O painel inteiro na tela, e colado na citação. */
async function conferirLugar(page: Page, citacao: Locator) {
  await page.waitForTimeout(350);
  const p = (await painel(page).boundingBox())!, c = (await citacao.boundingBox())!, tela = page.viewportSize()!;
  expect(p.x).toBeGreaterThanOrEqual(7.5);
  expect(p.x + p.width).toBeLessThanOrEqual(tela.width - 7.5);
  expect(p.y).toBeGreaterThanOrEqual(7.5);
  expect(p.y + p.height).toBeLessThanOrEqual(tela.height - 7.5);
  expect(Math.min(Math.abs(p.y - c.y - c.height - 8), Math.abs(c.y - p.y - p.height - 8))).toBeLessThan(1.5);
}

test("clique, Enter e Espaço abrem sem navegar; Esc devolve o foco à citação", async ({ page, context }) => {
  const palco = await abrir(page, "sources"), c = citacoes(palco).first(), url = page.url();
  for (const fazer of [() => c.click(), () => c.press("Enter"), () => c.press("Space")]) {
    await fazer();
    await expect(painel(page)).toBeVisible();
    await focado(painel(page));
    await conferirLugar(page, c);
    await page.keyboard.press("Escape");
    await expect(painel(page)).toHaveCount(0);
    await focado(c);
  }
  expect(page.url()).toBe(url);
  expect(context.pages()).toHaveLength(1);
});

test("a segunda vez fecha; tocar fora fecha; clicar em outra troca", async ({ page }) => {
  const palco = await abrir(page, "sources"), a = citacoes(palco).nth(0), b = citacoes(palco).nth(1);
  await a.click();
  await a.click();
  await expect(painel(page)).toHaveCount(0);
  await a.click();
  await palco.locator("p").first().click({ position: { x: 4, y: 4 } });
  await expect(painel(page)).toHaveCount(0);
  await focado(a);
  // O painel da primeira cobre parte do texto: pelo teclado, a troca vale em qualquer largura.
  await a.click();
  await b.evaluate((el: HTMLElement) => el.click());
  await expect(painel(page)).toHaveCount(1);
  await expect(painel(page)).toContainText("Manual de cobrança");
  // A citação agrupada traz as duas fontes.
  await expect(painel(page)).toContainText("Conversa com a Padaria Aurora");
  await conferirLugar(page, b);
});

test("Tab entra no painel e sai para depois da citação", async ({ page, browserName }) => {
  const palco = await abrir(page, "sources"), a = citacoes(palco).nth(0), b = citacoes(palco).nth(1);
  // Como no Safari, o Tab do WebKit pula os links.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await a.press("Enter");
  await page.keyboard.press(tab);
  await focado(painel(page).getByRole("link"));
  await page.keyboard.press(tab);
  await focado(painel(page).getByRole("button", { name: "Fechar" }));
  await page.keyboard.press(tab);
  await expect(painel(page)).toHaveCount(0);
  await focado(b);
  await b.press("Enter");
  await page.keyboard.press(`Shift+${tab}`);
  await expect(painel(page)).toHaveCount(0);
  await focado(b);
});

test("nas bordas da tela o painel vira e encolhe; rolando, acompanha, e some com a citação", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 420 });
  const palco = await abrir(page, "sources", 1), todas = citacoes(palco), n = await todas.count();
  for (let i = 0; i < n; i++) {
    for (const bloco of ["start", "end"] as const) {
      await todas.nth(i).evaluate((el, block) => el.scrollIntoView({ block, behavior: "instant" }), bloco);
      await todas.nth(i).press("Enter");
      await conferirLugar(page, todas.nth(i));
      await page.keyboard.press("Escape");
    }
  }
  await todas.first().evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await todas.first().press("Enter");
  await page.evaluate(() => scrollBy({ top: 40, behavior: "instant" }));
  await conferirLugar(page, todas.first());
  await page.evaluate(() => scrollBy({ top: -2000, behavior: "instant" }));
  await expect(painel(page)).toHaveCount(0);
  await focado(todas.first());
});

test("leva a marca do trecho, e nada vai à rede", async ({ page }) => {
  const pedidos: string[] = [];
  const palco = await abrir(page, "sources", 2);
  page.on("request", r => pedidos.push(r.url()));
  await citacoes(palco).last().click();
  await expect(painel(page).getByRole("button", { name: "Não sustenta a frase" })).toHaveCount(2);
  const cor = (l: Locator) => l.evaluate(el => getComputedStyle(el).getPropertyValue("--g-action").trim());
  expect(await cor(painel(page))).toBe(await cor(citacoes(palco).first()));
  expect(await cor(painel(page))).not.toBe(await cor(palco));
  await page.waitForTimeout(300);
  expect(pedidos).toEqual([]);
});

test.describe("toque", () => {
  // O Firefox do Playwright não tem isMobile; com hasTouch, o toque é simulado nos três.
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } });
  test("um toque abre sem navegar, outro fora fecha, e rolar com o painel aberto não fecha", async ({ page, context }) => {
    const palco = await abrir(page, "sources"), c = citacoes(palco).first(), url = page.url();
    await c.tap();
    await expect(painel(page)).toBeVisible();
    await conferirLugar(page, c);
    await page.evaluate(() => scrollBy({ top: 20, behavior: "instant" }));
    await conferirLugar(page, c);
    await palco.locator("p").first().tap({ position: { x: 4, y: 4 } });
    await expect(painel(page)).toHaveCount(0);
    expect(page.url()).toBe(url);
    expect(context.pages()).toHaveLength(1);
  });

  test("44 px por citação, sem roubar o toque da vizinha nem criar rolagem lateral", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "só o Chromium simula ponteiro grosso");
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    const palco = await abrir(page, "sources", 1), todas = citacoes(palco);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    expect(await todas.evaluateAll(els => els.map(el => { const s = getComputedStyle(el, "::after"); return Number.parseFloat(s.width) >= 44 && Number.parseFloat(s.height) >= 44; }))).not.toContain(false);
    expect(await todas.evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return [[r.left + 3, r.top + 3], [r.right - 3, r.bottom - 3], [r.left + r.width / 2, r.top + r.height / 2]].every(([x, y]) => el.contains(document.elementFromPoint(x!, y!))); }))).not.toContain(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    for (const c of await palco.locator("li > div > div:has(a, button)").all()) expect((await c.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await todas.first().tap();
    expect(Math.round((await painel(page).getByRole("button", { name: "Fechar" }).boundingBox())!.height)).toBeGreaterThanOrEqual(44);
  });
});

test("alto contraste: a citação tem contorno, e a aberta se distingue", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "o WebKit não simula alto contraste");
  await page.emulateMedia({ forcedColors: "active" });
  const palco = await abrir(page, "sources"), c = citacoes(palco).first();
  expect(await c.evaluate(el => { const s = getComputedStyle(el); return s.borderTopColor !== s.backgroundColor && s.borderTopStyle; })).toBe("solid");
});
