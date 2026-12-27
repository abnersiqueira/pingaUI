import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

provarCondicoes("cohort-chart");

const area = (palco: Locator) => palco.locator("[role=group][tabindex='0']");
const caixa = async (l: Locator) => (await l.boundingBox())!;
/** O contraste de cada célula e o brilho da escala, lidos como a tela os pinta. */
const medir = (palco: Locator) => palco.evaluate(raiz => {
  const tela = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const luz = (...cores: string[]) => {
    for (const c of cores) { tela.fillStyle = c; tela.fillRect(0, 0, 1, 1); }
    const [r, g, b] = [...tela.getImageData(0, 0, 1, 1).data].map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const painel = document.createElement("i");
  painel.style.background = "var(--g-panel)";
  raiz.append(painel);
  const fundo = getComputedStyle(painel).backgroundColor, celulas = [...raiz.querySelectorAll<HTMLElement>("tbody td[style]")].map(td => {
    const s = getComputedStyle(td), a = luz(fundo, s.backgroundColor), b = luz(s.color);
    return { valor: Number.parseFloat(td.textContent!), parcial: "partial" in td.dataset, acesa: td.matches("tr[data-ativo] > *, [data-ativo]"), luz: a, contraste: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
  });
  painel.remove();
  return celulas;
});

test("cohort-chart: o texto se lê sobre cada tom, nos dois temas e em cada destaque, e a escala não volta atrás", async ({ page }) => {
  const palco = await abrir(page, "cohort-chart");
  for (const tema of ["dark", "light"]) for (const cor of ["blue", "neutral", "violet", "green", "amber", "orange", "coral", "rose"]) {
    await page.evaluate(([t, c]) => { document.documentElement.dataset.theme = t; document.documentElement.dataset.accent = c; }, [tema, cor]);
    const celulas = await medir(palco), nome = `${tema} ${cor}`;
    expect(celulas).toHaveLength(78);
    expect(Math.min(...celulas.map(c => c.contraste)), nome).toBeGreaterThanOrEqual(4.5);
    const cheias = celulas.filter(c => !c.parcial).sort((a, b) => a.valor - b.valor), sinal = tema === "dark" ? 1 : -1;
    for (const [i, c] of cheias.entries()) if (i && c.valor > cheias[i - 1]!.valor) expect((c.luz - cheias[i - 1]!.luz) * sinal, `${nome} ${c.valor}`).toBeGreaterThan(-0.004);
  }
});

/** Tudo lido de uma vez: a página da vitrine rola suave. */
const inteira = async (page: Page, palco: Locator) => {
  const c = await palco.evaluate(raiz => Object.fromEntries(Object.entries({ alvo: "tr[data-ativo] td[data-ativo]", rolagem: "[data-rola]", nome: "tbody th", cabeca: "thead tr:last-child" }).map(([k, s]) => [k, raiz.querySelector(s)!.getBoundingClientRect().toJSON() as DOMRect]))) as Record<string, DOMRect>;
  expect(c.alvo!.left).toBeGreaterThanOrEqual(c.nome!.right - 1);
  expect(c.alvo!.right).toBeLessThanOrEqual(c.rolagem!.right + 1);
  expect(c.alvo!.top).toBeGreaterThanOrEqual(c.cabeca!.bottom - 1);
  expect(c.alvo!.bottom).toBeLessThanOrEqual(c.rolagem!.bottom + 1);
  expect(await page.evaluate(() => scrollX)).toBe(0);
};
test("cohort-chart: 36 turmas em 360 px: as setas trazem a célula, sem escondê-la atrás do nome nem do topo", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const palco = await abrir(page, "cohort-chart", 6), nome = palco.locator("tbody th").first(), antes = (await caixa(nome)).x;
  await area(palco).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("End");
  await inteira(page, palco);
  // 2 px: o vão antes da primeira coluna.
  expect(Math.abs((await caixa(nome)).x - antes)).toBeLessThanOrEqual(2);
  for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowLeft");
  await inteira(page, palco);
  for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowDown");
  await inteira(page, palco);
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowUp");
  await inteira(page, palco);
});

test("cohort-chart: trocar de vista e de tabela pelo teclado mantém o foco", async ({ page }) => {
  const palco = await abrir(page, "cohort-chart"), curvas = palco.getByRole("button", { name: "Curvas" });
  await curvas.focus();
  await page.keyboard.press("Enter");
  await expect(palco.getByRole("table")).toHaveCount(0);
  await expect(curvas).toBeFocused();
  await palco.getByRole("button", { name: "Ver em tabela" }).press("Enter");
  // Na tabela, escolher entre grade e curvas não mudaria nada à vista.
  await expect(curvas).toBeHidden();
  await expect(palco.getByRole("button", { name: "Ver em gráfico" })).toBeFocused();
});

test.describe("em tela de toque", () => {
  test.use({ hasTouch: true });
  test("cohort-chart: arrastar o dedo para o lado rola a grade, e não a página", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "só o Chromium simula o arraste do dedo");
    await page.setViewportSize({ width: 360, height: 800 });
    const palco = await abrir(page, "cohort-chart"), rolagem = palco.locator("[data-rola]");
    await page.waitForTimeout(600);
    const agora = await caixa(palco.locator('[data-i="3"] > [data-j="3"]'));
    const cdp = await page.context().newCDPSession(page), dedo = (type: "touchStart" | "touchMove" | "touchEnd", dx = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: agora.x + 20 - dx, y: agora.y + 10 }] });
    await dedo("touchStart");
    for (let k = 1; k <= 15; k++) { await dedo("touchMove", k * 8); await page.waitForTimeout(16); }
    await dedo("touchEnd");
    expect(await rolagem.evaluate(el => el.scrollLeft)).toBeGreaterThan(60);
    expect(await page.evaluate(() => scrollX)).toBe(0);
  });
  test("cohort-chart: tocar mantém a leitura depois de soltar, e célula e botões têm 44 px", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "o Firefox do Playwright não simula ponteiro grosso");
    await page.setViewportSize({ width: 360, height: 800 });
    const palco = await abrir(page, "cohort-chart", 3), celula = palco.locator('[data-i="1"] > [data-j="1"]');
    await celula.tap();
    await expect(palco.getByText("Abrir os 251 clientes de set")).toBeVisible();
    await expect(palco.locator("h3 ~ p")).toHaveText("set, mês 1, 251 de 312, 0,9 ponto abaixo da média");
    await expect(celula).toHaveAttribute("aria-current", "true");
    test.skip(!(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)), "sem ponteiro grosso neste motor");
    for (const l of [celula, palco.getByRole("button", { name: "Curvas" })]) { const c = await caixa(l); expect(c.height).toBeGreaterThanOrEqual(44); expect(c.width).toBeGreaterThanOrEqual(44); }
  });
});
