import { expect, test, type Locator } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

const slug = "status-grid";
provarCondicoes(slug);

const leitura = (g: Locator) => g.locator("[data-texto]");
const lida = (g: Locator) => g.locator("[data-lida]");

test("o ponteiro lê, a leitura não empurra o desenho, e a legenda apaga o resto", async ({ page }) => {
  const g = (await abrir(page, slug)).getByRole("region", { name: "Conversas" }), celulas = g.locator("[data-i]");
  await expect(leitura(g)).toHaveText("480");
  const antes = (await celulas.nth(100).boundingBox())!;
  await celulas.nth(100).hover();
  await expect(leitura(g)).toHaveText("Conversa 4200");
  expect(await celulas.nth(100).boundingBox()).toEqual(antes);
  const cor = (i: number) => celulas.nth(i).evaluate(el => getComputedStyle(el).backgroundColor);
  const comum = await cor(0);
  await g.getByRole("button", { name: /^Falhou/ }).click();
  await page.mouse.move(2, 2);
  await expect(leitura(g)).toHaveText("8");
  await expect.poll(() => cor(0)).not.toBe(comum);
});

test("as setas seguem o desenho, linha a linha, em qualquer largura", async ({ page }) => {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const g = (await abrir(page, slug)).getByRole("region", { name: "Conversas" });
    await g.getByRole("group", { name: "Conversas" }).focus();
    await page.keyboard.press("ArrowRight");
    const antes = (await lida(g).boundingBox())!;
    await page.keyboard.press("ArrowDown");
    const depois = (await lida(g).boundingBox())!;
    expect(Math.abs(depois.x - antes.x), String(width)).toBeLessThan(1);
    expect(depois.y - antes.y, String(width)).toBeGreaterThan(antes.height);
    expect(depois.y - antes.y, String(width)).toBeLessThan(antes.height * 2);
  }
});

test("ao vivo, ninguém muda de lugar, e pausar para tudo", async ({ page }) => {
  const g = (await abrir(page, slug, 1)).getByRole("region", { name: "Tarefas" });
  // Depois de 3 passos, quem ainda existe está no mesmo quadrado.
  await g.locator("[data-i='150']").hover();
  const nome = await leitura(g).textContent(), lugar = await lida(g).getAttribute("data-i");
  await page.waitForTimeout(3700);
  if (await leitura(g).textContent() === nome) expect(await lida(g).getAttribute("data-i")).toBe(lugar);
  await g.getByRole("button", { name: "Pausar" }).click();
  const quadro = () => g.locator("[data-i]").evaluateAll(l => l.map(e => e.getAttribute("style") ?? "vaga").join());
  const antes = await quadro();
  await page.waitForTimeout(2600);
  expect(await quadro()).toBe(antes);
});

test("a cor do que pede ação se destaca da comum, nos dois temas", async ({ page }) => {
  const g = (await abrir(page, slug)).getByRole("region", { name: "Conversas" });
  for (const tema of ["dark", "light"]) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
    await page.waitForTimeout(400);
    const razao = await g.evaluate(raiz => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const luz = (cor: string) => { ctx.fillStyle = cor; ctx.fillRect(0, 0, 1, 1); const [r, v, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(c => c / 255).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * v! + 0.0722 * b!; };
      const cor = (nome: string) => { const e = [...raiz.querySelectorAll("button")].find(b => b.textContent!.startsWith(nome))!.querySelector("i")!, s = getComputedStyle(e); return luz(e.dataset.marca === "outline" ? s.borderTopColor : s.backgroundColor); };
      const entre = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return ["Espera uma pessoa", "Falhou"].map(n => entre(cor(n), cor("Com a IA")));
    });
    for (const r of razao) expect(r, tema).toBeGreaterThan(2.5);
  }
});

test.describe("no toque", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("o primeiro toque lê e o segundo abre; a legenda tem 44 px", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "o Firefox do Playwright não simula ponteiro grosso");
    const g = (await abrir(page, slug, 2)).getByRole("region", { name: "Mesas do salão" });
    await g.locator("[data-i='3']").tap();
    await expect(leitura(g)).toHaveText("Mesa 4");
    await page.getByRole("heading", { level: 1 }).tap();
    await expect(leitura(g)).toHaveText("Mesa 13");
    await g.locator("[data-i='3']").tap();
    await g.locator("[data-i='3']").tap();
    await page.getByRole("heading", { level: 1 }).tap();
    await expect(leitura(g)).toHaveText("Mesa 4");
    expect((await g.getByRole("button", { name: /^Livre/ }).boundingBox())!.height).toBeGreaterThanOrEqual(browserName === "chromium" ? 44 : 32);
  });
});
