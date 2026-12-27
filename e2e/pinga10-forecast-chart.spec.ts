import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

const slug = "forecast-chart";
provarCondicoes(slug, { exemplo: 1 });

const desenho = (raiz: Locator) => raiz.locator("[role=group] > svg");
const detalhe = (raiz: Locator) => raiz.locator("h3 ~ p");
const apontar = async (page: Page, svg: Locator, parte: number) => {
  const b = (await svg.boundingBox())!;
  await page.mouse.move(b.x + b.width * parte, b.y + b.height / 2);
};

test("o ponteiro lê no cabeçalho, diz que é previsão, e sair volta para hoje", async ({ page }) => {
  const palco = await abrir(page, slug), svg = desenho(palco);
  await expect(detalhe(palco)).toHaveText("Em dez de 2026, +7,4% sobre nov");
  await apontar(page, svg, 0.99);
  await expect(detalhe(palco)).toHaveText("Previsão para abr de 2027, entre R$ 70,7 mil e R$ 84,3 mil");
  await expect(palco.locator("[data-texto]")).toHaveText("R$ 77,5 mil");
  await page.mouse.move(2, 2);
  await expect(detalhe(palco)).toHaveText("Em dez de 2026, +7,4% sobre nov");
});

test("teclado percorre, anuncia e guarda o foco ao trocar para a tabela", async ({ page }) => {
  const palco = await abrir(page, slug, 1), area = palco.getByRole("group", { name: "Vendas por mês" });
  await area.focus();
  await page.keyboard.press("End");
  await expect(palco.getByRole("status")).toHaveText(/^604, Previsão para jan de 2027, 50% entre 568 e 640, 90% entre 520 e 700 · Meta 540 · Ano anterior 512$/);
  const troca = palco.getByRole("button", { name: "Ver em tabela" });
  await troca.focus();
  await page.keyboard.press("Enter");
  await expect(palco.getByRole("row")).toHaveCount(14);
  await expect(palco.getByRole("button", { name: "Ver em gráfico" })).toBeFocused();
});

test("cada linha tem 3:1 sobre o painel, nos dois temas", async ({ page }) => {
  for (const tema of ["dark", "light"]) {
    const palco = await abrir(page, slug, 1);
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
    await page.waitForTimeout(400);
    const contrastes = await palco.evaluate(raiz => {
      const tela = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const luz = (cor: string) => { tela.clearRect(0, 0, 1, 1); tela.fillStyle = "#000"; tela.fillStyle = cor; tela.fillRect(0, 0, 1, 1); const [r, g, b] = [...tela.getImageData(0, 0, 1, 1).data].map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
      const sonda = (cor: string) => { const s = document.createElement("i"); s.style.color = cor; raiz.querySelector("svg[class] [data-linha]")!.closest("section")!.append(s); const v = getComputedStyle(s).color; s.remove(); return v; };
      const fundo = luz(sonda("var(--g-panel)")), svg = raiz.querySelector("[data-linha]")!.closest("svg")!;
      return ["--_real", "--_previsao", "--_meta", "--_anterior"].map(nome => { const l = luz(sonda(svg.style.getPropertyValue(nome))); return [nome, (Math.max(l, fundo) + 0.05) / (Math.min(l, fundo) + 0.05)] as const; });
    });
    for (const [nome, razao] of contrastes) expect(razao, `${tema} ${nome}`).toBeGreaterThanOrEqual(3);
  }
});

test("no toque, arrastar de lado lê os pontos", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "toque só pelo Chromium");
  const contexto = await browser.newContext({ viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true }), page = await contexto.newPage(), cdp = await contexto.newCDPSession(page);
  const palco = await abrir(page, slug), b = (await desenho(palco).boundingBox())!, y = b.y + b.height / 2;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + b.width * 0.3, y }] });
  for (let i = 4; i <= 9; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: b.x + b.width * i * 0.11, y }] });
  await expect(detalhe(palco)).toContainText("Previsão para");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(detalhe(palco)).toContainText("Em dez de 2026");
  await contexto.close();
});

test("um período sozinho, vazio e erro continuam legíveis", async ({ page }) => {
  const palco = await abrir(page, slug, 3);
  await expect(palco.getByText("Em 1 de nov de 2026")).toBeVisible();
  await expect(palco.getByText("Nada para mostrar neste período")).toBeVisible();
  await expect(palco.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  expect(await palco.innerHTML()).not.toMatch(/NaN|Infinity/);
});

test("em alto contraste, os textos do eixo e a previsão usam a cor de texto do sistema", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "alto contraste só pelo Chromium");
  await page.emulateMedia({ forcedColors: "active" });
  const palco = await abrir(page, slug, 1);
  const cor = (seletor: string, nome: string) => palco.locator(seletor).first().evaluate((el, nome) => getComputedStyle(el).getPropertyValue(nome), nome);
  const texto = await cor("h3", "color");
  expect(await cor("[data-eixo=x]", "fill")).toBe(texto);
  expect(await cor("[data-linha=previsao]", "stroke")).toBe(texto);
});
