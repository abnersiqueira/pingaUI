import { expect, test, type Locator, type Page } from "@playwright/test";

const abrir = async (page: Page, slug: string) => { await page.goto(`/componentes/${slug}`); await expect(page.locator(".palco-area > *").first()).toBeVisible(); };
const largura = (alvo: Locator) => alvo.evaluate(el => el.getBoundingClientRect().width);
const longo = "maria.aparecida.de.souza.oliveira.santos@empresa-exemplo.com.br";
const semRolagem = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
/** Algum texto passa da caixa de quem o contém? */
const cortes = (alvo: Locator) => alvo.evaluate(raiz => {
  const limite = raiz.getBoundingClientRect(), fora: string[] = [], textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (textos.nextNode()) {
    const no = textos.currentNode, pai = no.parentElement!;
    if (!no.textContent!.trim() || pai.closest("[class*=srOnly], [class*=sizer]")) continue;
    const faixa = document.createRange(); faixa.selectNodeContents(no);
    for (const r of faixa.getClientRects()) if (r.right > limite.right + 1 || r.left < limite.left - 1) fora.push(no.textContent!);
  }
  return fora;
});

test("Badge: o ponto aparece, e na tabela o texto cortado sai inteiro sob o mouse", async ({ page }) => {
  await abrir(page, "badge");
  const ponto = page.locator(".palco").first().locator("[class*=_dot_]").first();
  expect(await largura(ponto)).toBeGreaterThanOrEqual(5);
  const celula = page.getByRole("gridcell").filter({ hasText: "Aguardando retorno" }), badge = celula.locator("[class*=_badge_]");
  await badge.scrollIntoViewIfNeeded();
  expect((await badge.boundingBox())!.width).toBeLessThanOrEqual((await celula.boundingBox())!.width);
  await badge.hover();
  await expect(badge).toHaveAttribute("title", "Aguardando retorno do cliente");
  const inteira = page.getByRole("gridcell").filter({ hasText: "Aberta" }).locator("[class*=_badge_]");
  await inteira.hover();
  await expect(inteira).not.toHaveAttribute("title");
});

test("Avatar: foto, foto quebrada e telefone", async ({ page }) => {
  await abrir(page, "avatar");
  const de = (name: string) => page.getByRole("img", { name, exact: true });
  await expect(de("Carla Reis").locator("img")).toBeVisible();
  await expect(de("Carla Reis").getByText("CR")).toBeHidden();
  await expect(de("Davi Nunes").locator("img")).toHaveCount(0);
  await expect(de("Davi Nunes").getByText("DN")).toBeVisible();
  expect(await largura(de("+55 11 90000-0000").locator("svg"))).toBeGreaterThan(20);
  await expect(de("Bruno Lima, em pausa")).toBeVisible();
});

test("MetricCard: tentar de novo pelo teclado leva o foco ao cartão, e o número chega", async ({ page }) => {
  await abrir(page, "metric-card");
  const cartao = page.getByRole("group", { name: "Na fila" });
  await cartao.getByRole("button", { name: "Tentar de novo: Na fila" }).press("Enter");
  await expect(cartao).toBeFocused();
  await expect(cartao).toContainText("42");
});

test("DataTable vazia: limpar o filtro devolve as linhas e guarda o foco", async ({ page }) => {
  await page.goto("/componentes/data-table");
  await page.getByRole("button", { name: "Limpar filtro" }).press("Enter");
  const grade = page.getByRole("grid", { name: "Clientes filtrados" });
  await expect(grade.getByRole("gridcell", { name: "Ana Souza" })).toBeVisible();
  expect(await grade.evaluate(el => el.parentElement === document.activeElement)).toBe(true);
});

test("em 320 px, valor enorme em cartão de 160 px e e-mail de 60 caracteres cabem", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await abrir(page, "metric-card");
  const cartao = page.getByRole("group", { name: "Conversas", exact: true });
  await cartao.evaluate((el, longo) => {
    el.style.width = "160px";
    el.querySelector("[class*=_caixa_] > span")!.textContent = "R$\u00a0999.999.999.999,99";
    el.querySelector("[class*=_rotulo_] [class*=_text_]")!.textContent = longo;
  }, longo);
  expect(await cortes(cartao)).toEqual([]);
  expect(parseFloat(await cartao.locator("[class*=_numero_]").evaluate(el => getComputedStyle(el).fontSize))).toBe(16);
  await semRolagem(page);
  await abrir(page, "empty-state");
  const vazio = page.locator(".palco-area section").first();
  await vazio.evaluate((el, longo) => { for (const linha of el.querySelectorAll("[class*=_line_]")) linha.textContent = longo; }, longo);
  expect(await cortes(vazio)).toEqual([]);
  await semRolagem(page);
});

test.describe("só no Chromium", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "forced-colors só é simulado no Chromium, e a cor não muda com o motor");

  test("em alto contraste, as peças têm borda, e a presença muda de forma", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const borda = (alvo: Locator) => alvo.evaluate(el => { const s = getComputedStyle(el); return s.borderTopWidth !== "0px" && s.borderTopStyle === "solid" && s.borderTopColor !== s.backgroundColor; });
    await abrir(page, "badge");
    expect(await borda(page.locator(".palco").first().locator("[class*=_badge_]").first())).toBe(true);
    await abrir(page, "avatar");
    expect(await borda(page.getByRole("img", { name: "Bruno Lima, em pausa", exact: true }))).toBe(true);
    const fundos = await page.locator(".palco [class*=_status_]").evaluateAll(nos => nos.map(n => { const s = getComputedStyle(n); return s.backgroundImage + s.backgroundColor; }));
    expect(new Set(fundos).size).toBe(3);
    await abrir(page, "metric-card");
    expect(await borda(page.getByRole("group", { name: "Conversas", exact: true }))).toBe(true);
    await abrir(page, "skeleton");
    expect(await borda(page.locator(".palco").first().locator("[class*=_line_]").first())).toBe(true);
  });

  for (const tema of ["dark", "light"]) test(`contraste das peças nos 8 destaques, tema ${tema}`, async ({ page }) => {
    const medir = (seletores: [string, string | null, number][]) => page.evaluate(({ tema, seletores }) => {
      const html = document.documentElement, falhas: string[] = [], ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
      html.dataset.theme = tema;
      const pintar = (cores: string[]) => { ctx.clearRect(0, 0, 1, 1); for (const c of cores) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); } return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const luz = (rgb: number[]) => { const [r, g, b] = rgb.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
      const fundosDe = (el: Element | null): string[] => (el ? [...fundosDe(el.parentElement), getComputedStyle(el).backgroundColor] : []);
      let conferidos = 0;
      for (const destaque of ["blue", "neutral", "violet", "green", "amber", "orange", "coral", "rose"]) {
        html.dataset.accent = destaque;
        for (const [seletor, propriedade, minimo] of seletores) for (const el of document.querySelectorAll(seletor)) {
          for (const n of [el, ...document.querySelectorAll("*")]) n.getAnimations().forEach(a => { if (a.effect!.getComputedTiming().iterations !== Infinity) a.finish(); });
          const fundos = fundosDe(propriedade ? el.parentElement : el), cor = propriedade ? getComputedStyle(el).getPropertyValue(propriedade) : getComputedStyle(el).color;
          const sonda = document.body.appendChild(document.createElement("i")); sonda.style.color = cor;
          const frente = propriedade ? getComputedStyle(el).borderTopColor && getComputedStyle(sonda).color : cor; sonda.remove();
          const [a, b] = [luz(pintar([...fundos, frente])), luz(pintar(fundos))].sort((x, y) => y - x) as [number, number], c = (a + 0.05) / (b + 0.05);
          conferidos++;
          if (c < minimo) falhas.push(`${destaque}: ${el.textContent || el.className} ${c.toFixed(2)}`);
        }
      }
      return { falhas, conferidos };
    }, { tema, seletores });
    const conferir = async (seletores: [string, string | null, number][]) => {
      // As demonstrações carregam aos poucos.
      for (const [seletor] of seletores) await page.locator(seletor).first().waitFor({ state: "attached" });
      await page.waitForLoadState("networkidle");
      const { falhas, conferidos } = await medir(seletores); expect(conferidos).toBeGreaterThan(7); expect(falhas).toEqual([]); };
    await abrir(page, "badge");
    await conferir([[".palco [class*=_badge_]", null, 4.5]]);
    await abrir(page, "avatar");
    await conferir([[".palco [class*=_fallback_]:not([data-off])", null, 4.5], [".palco [class*=_status_]", "color", 3]]);
    await abrir(page, "metric-card");
    await conferir([[".palco small", null, 4.5], [".palco [class*=_falha_] span", null, 4.5]]);
  });
});
