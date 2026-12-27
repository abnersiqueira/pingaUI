import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";
import { menorContraste } from "./apoio/contraste";
import { terminar } from "./apoio/tempo";

const slug = "peek";
provarCondicoes(slug, { preparar: async palco => { await linha(palco, "1045").focus(); await palco.page().keyboard.press("Space"); } });

const caixa = async (alvo: Locator) => (await alvo.boundingBox())!;
const previa = (page: Page, nome: string | RegExp = /^Pedido/) => page.getByRole("region", { name: nome });
const linha = (palco: Locator, id: string) => palco.locator(`[data-row-id="${id}"]`);
/** Abre no pedido dado e espera o conteúdo. */
async function espiar(page: Page, id = "1045") {
  const palco = await abrir(page, slug), alvo = linha(palco, id);
  await alvo.focus();
  await page.keyboard.press("Space");
  await expect(previa(page)).toHaveAttribute("data-status", "ready");
  return { palco, alvo, peek: previa(page) };
}
const separadas = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

test("anda, espia, lê e abre: o foco fica na linha, que nunca é coberta", async ({ page }) => {
  const { palco, peek } = await espiar(page);
  await expect(peek).toHaveAccessibleName("Pedido 1045");
  await expect(peek).toContainText("4 de 24");
  // Até o fim da tabela, que rola e vira a prévia de lado.
  const lados = new Set<string>();
  for (let n = 1046; n <= 1065; n++) {
    await page.keyboard.press("ArrowDown");
    await expect(linha(palco, String(n))).toBeFocused();
    await expect(peek).toHaveAccessibleName(`Pedido ${n}`);
    await expect.poll(async () => { const [l, p] = [await caixa(linha(palco, String(n))), await caixa(peek)]; return separadas(l, p) && Math.min(Math.abs(p.y - l.y - l.height), Math.abs(l.y - p.y - p.height), Math.abs(p.x - l.x - l.width), Math.abs(l.x - p.x - p.width)); }, { message: String(n) }).toBeCloseTo(12, 0);
    lados.add((await peek.getAttribute("data-side"))!);
    await expect(palco.locator("[data-peek=open]")).toHaveCount(1);
    await expect(linha(palco, String(n))).toHaveAttribute("data-peek", "open");
  }
  await expect(peek).toContainText("24 de 24");
  await page.keyboard.press("Enter");
  await expect(peek).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Pedido 1065" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(linha(palco, "1065")).toBeFocused();
});

test("com o mouse: o botão da linha liga, troca e desliga", async ({ page }) => {
  // Alta o bastante para a prévia abrir embaixo da linha: em cima, cobriria os olhos que o teste clica.
  await page.setViewportSize({ width: 1280, height: 1100 });
  const palco = await abrir(page, slug), olho = (n: number) => palco.getByRole("button", { name: `Espiar o pedido ${n}` });
  await olho(1042).click();
  await expect(previa(page, "Pedido 1042")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(previa(page)).toHaveCount(0);
  await olho(1044).click();
  await expect(previa(page, "Pedido 1044")).toBeVisible();
  await olho(1043).click();
  await expect(previa(page, "Pedido 1043")).toBeVisible();
  await olho(1043).click();
  await expect(previa(page)).toHaveCount(0);
});

test("Tab entra na prévia, passa por ela e volta à lista", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "no WebKit, o Tab não para em botões");
  const { alvo, peek } = await espiar(page);
  await page.keyboard.press("Tab");
  await expect(peek.getByRole("group", { name: "Pedido 1045" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(peek.getByRole("button", { name: "Fechar prévia" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(alvo).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab"); // o fim da prévia: segue da linha
  await expect(alvo.getByRole("button")).toBeFocused();
  await expect(peek).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(peek).toHaveCount(0);
});

test("a lista que rola leva a linha embora, e a prévia sai junto; ordenar a mantém na linha dela", async ({ page }) => {
  const { palco, peek } = await espiar(page, "1043");
  const grade = palco.getByRole("grid");
  await grade.evaluate(el => { el.scrollTop = 20; });
  // Ainda à vista: anda com ela.
  await expect.poll(async () => { const [l, p] = [await caixa(linha(palco, "1043")), await caixa(peek)]; return p.y - l.y - l.height; }).toBeCloseTo(12, 0);
  await grade.evaluate(el => { el.scrollTop = 600; });
  await expect(peek).toHaveCount(0);
  await grade.evaluate(el => { el.scrollTop = 0; });
  await expect(peek).toHaveCount(0);

  await linha(palco, "1045").focus();
  await page.keyboard.press("Space");
  await palco.getByRole("button", { name: "Cliente" }).click();
  // Ordenada por cliente, a linha anda; a prévia a acompanha ou, se ela sair da vista, fecha.
  await terminar(page);
  await page.waitForTimeout(150);
  if (await peek.count()) {
    const l = await caixa(linha(palco, "1045")), p = await caixa(peek);
    expect(separadas(l, p)).toBe(true);
    await expect(peek).toHaveAccessibleName("Pedido 1045");
  }
});

test("cabe em 320 px e em tela baixa, sem cobrir a linha", async ({ page }) => {
  for (const [width, height] of [[320, 700], [390, 520], [900, 380]] as const) {
    await page.setViewportSize({ width, height });
    const { alvo, peek } = await espiar(page, "1043");
    await terminar(page);
    const l = await caixa(alvo), p = await caixa(peek);
    expect(p.x, `${width}`).toBeGreaterThanOrEqual(0);
    expect(p.x + p.width).toBeLessThanOrEqual(width);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y + p.height).toBeLessThanOrEqual(height);
    expect(p.height).toBeLessThanOrEqual(height * 0.6 + 1);
    expect(separadas(l, p), `${width}x${height}`).toBe(true);
    await page.keyboard.press("Escape");
  }
});

/** Tudo atrás da prévia vira um muro da cor pior para o tema. */
const parede = (cor: string) => { const fora = "*:not([data-weight=thick], [data-weight=thick] *)"; return `*,*::before,*::after{transition:none!important}${fora},${fora}::before,${fora}::after{background:${cor}!important;color:${cor}!important;border-color:${cor}!important;box-shadow:none!important;outline-color:${cor}!important}`; };
for (const [tema, cor] of [["dark", "#fff"], ["light", "#000"]] as const) {
  test(`${tema}: 4,5:1 em todo texto da prévia, no pior fundo`, async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "o WebKit do contêiner não pinta o desfoque");
    const { peek } = await espiar(page);
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
    // A lista de avisos, vazia, fica por cima e também viraria muro.
    await page.addStyleTag({ content: `${parede(cor)} [data-toast-list]{display:none!important}` });
    await page.waitForTimeout(500);
    const medidas = await menorContraste(page, peek);
    expect(medidas.length).toBeGreaterThan(8);
    expect(medidas.filter(m => m.contraste < (m.texto === "ícone" ? 3 : 4.5))).toEqual([]);
  });
}

test("sólida quando pedido", async ({ page, browserName }) => {
  for (const midia of [{ forcedColors: "active" }, { contrast: "more" }, null] as const) {
    await page.emulateMedia({ forcedColors: null, contrast: null, ...midia });
    const { peek, alvo } = await espiar(page);
    if (!midia) await page.evaluate(() => { document.documentElement.dataset.material = "solid"; });
    else if (!(await page.evaluate(c => matchMedia(c).matches, "forcedColors" in midia ? "(forced-colors: active)" : "(prefers-contrast: more)"))) continue;
    expect(await peek.evaluate(el => getComputedStyle(el).backdropFilter)).toBe("none");
    if (midia && "forcedColors" in midia && browserName !== "webkit") expect(await alvo.evaluate(el => getComputedStyle(el).outlineStyle)).toBe("solid");
  }
});

test.describe("no toque", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("segurar abre e fixa; o dedo que solta não clica; rolar não abre; alvos de 44 px", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "só o Chromium deixa segurar o dedo");
    const palco = await abrir(page, slug), alvo = linha(palco, "1044"), cdp = await page.context().newCDPSession(page);
    await alvo.evaluate(el => { el.addEventListener("click", () => { document.body.dataset.clicou = ""; }); });
    const l = await caixa(alvo), ponto = { x: 80, y: l.y + 20 };
    const dedo = (type: "touchStart" | "touchMove" | "touchEnd", y = ponto.y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: ponto.x, y }] });
    await dedo("touchStart");
    for (let i = 1; i <= 6; i++) await dedo("touchMove", ponto.y - i * 8);
    await page.waitForTimeout(600);
    await dedo("touchEnd");
    await expect(previa(page)).toHaveCount(0);
    await page.waitForTimeout(300);
    const agora = await caixa(alvo);
    ponto.y = agora.y + 20;
    await dedo("touchStart");
    await page.waitForTimeout(700);
    await expect(previa(page, "Pedido 1044")).toBeVisible();
    await dedo("touchEnd");
    await page.waitForTimeout(300);
    await expect(previa(page, "Pedido 1044")).toBeVisible();
    expect(await page.evaluate(() => "clicou" in document.body.dataset)).toBe(false);
    expect(await page.evaluate(() => getSelection()!.toString())).toBe("");
    for (const b of await previa(page).getByRole("button").all()) { const r = await caixa(b); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44); }
    // Sem setas no toque, dois botões trocam de item.
    await previa(page).getByRole("button", { name: "Próximo" }).tap();
    await expect(previa(page, "Pedido 1045")).toBeVisible();
    await previa(page).getByRole("button", { name: "Anterior" }).tap();
    await expect(previa(page, "Pedido 1044")).toBeVisible();
    // Tocar fora fecha.
    await page.touchscreen.tap(230, 28);
    await expect(previa(page)).toHaveCount(0);
  });
});
