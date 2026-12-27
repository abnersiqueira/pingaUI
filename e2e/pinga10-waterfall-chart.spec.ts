import { expect, test, type Locator } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

const slug = "waterfall-chart";
const grafico = (palco: Locator, nome: string) => palco.getByRole("region", { name: nome, exact: true });
const leitura = (g: Locator) => g.locator("[data-texto]");
const caixa = async (l: Locator) => (await l.boundingBox())!;

provarCondicoes(slug, { exemplo: 1 });

for (const largura of [320, 1440]) {
  test(`nenhum valor ou nome encosta no vizinho nem sai do desenho, em ${largura} px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });
    for (const exemplo of [0, 1, 2]) {
      const palco = await abrir(page, slug, exemplo);
      await expect(palco.locator("[data-parte]").first()).toBeVisible();
      const ruins = await palco.evaluate(raiz => {
        const quadro = raiz.querySelector("[data-parte]")!.parentElement!, q = quadro.getBoundingClientRect(), ruins: string[] = [];
        const textos = [...quadro.querySelectorAll("[data-parte] span")].filter(e => e.textContent).map(e => { const f = document.createRange(); f.selectNodeContents(e); return { t: e.textContent!, r: f.getBoundingClientRect(), e }; });
        for (const a of textos) {
          if (a.r.left < q.left - 1 || a.r.right > q.right + 1 || a.r.top < q.top - 1) ruins.push(`fora: ${a.t}`);
          for (const b of textos) if (a !== b && a.t < b.t && a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 2 && b.r.top < a.r.bottom - 2 && a.e.scrollHeight <= a.e.clientHeight + 1 && b.e.scrollHeight <= b.e.clientHeight + 1) ruins.push(`${a.t} x ${b.t}`);
        }
        if (quadro.scrollWidth > quadro.clientWidth + 1) ruins.push("rola");
        return ruins;
      });
      expect(ruins, `${largura} px, exemplo ${exemplo + 1}`).toEqual([]);
    }
  });
}

test("só com o teclado: anda, escolhe, e o Esc volta em dois passos sem perder o foco", async ({ page }) => {
  const g = grafico(await abrir(page, slug), "Receita recorrente"), area = g.getByRole("group");
  await area.focus();
  await page.keyboard.press("End");
  await expect(g.getByRole("status")).toHaveText("R$ 66,9 mil, Dezembro");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(g.getByRole("status")).toHaveText("−R$ 7,6 mil, Saídas: quem cancelou, escolhida");
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press("Space");
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.keyboard.press("Escape");
  await expect(leitura(g)).toHaveText("+R$ 18,9 mil");
  await expect(area).toBeFocused();
});

test("24 partes em pé rolam só dentro do gráfico, e a seta traz a parte à vista", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const g = grafico(await abrir(page, slug, 4), "24 partes em pé: rola de lado"), quadro = g.locator("[data-parte]").first().locator("..");
  expect(await quadro.evaluate(q => q.scrollWidth - q.clientWidth)).toBeGreaterThan(400);
  await g.getByRole("group").focus();
  await page.keyboard.press("End");
  await expect.poll(async () => { const u = await caixa(g.locator("[data-parte]").last()), q = await caixa(quadro); return u.x + u.width <= q.x + q.width + 1; }).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("valor minúsculo tem barra à vista, e o eixo cortado aparece na tela", async ({ page }) => {
  const g = grafico(await abrir(page, slug, 2), "Contatos na base"), minima = g.locator("[data-parte=repetidos] [data-sentido]");
  await expect(g.getByText(/O eixo começa em .*, não em zero/)).toBeVisible();
  await expect(g.locator("[data-corte]")).toHaveCount(2);
  expect(await g.locator("[data-corte]").first().evaluate(e => getComputedStyle(e).maskImage)).toContain("linear-gradient");
  expect((await caixa(minima)).height).toBeGreaterThanOrEqual(2.9);
  await g.getByText("Do zero", { exact: true }).click();
  await expect(g.getByText(/O eixo começa em/)).toHaveCount(0);
  await expect(g.locator("[data-corte]")).toHaveCount(0);
  expect((await caixa(minima)).height).toBeGreaterThanOrEqual(2.9);
});

test("as barras têm 3:1 de contraste com o fundo, nos dois temas e em todo destaque", async ({ page }) => {
  const palco = await abrir(page, slug);
  for (const tema of ["dark", "light"]) for (const cor of ["blue", "neutral", "violet", "green", "amber", "orange", "coral", "rose"]) {
    await page.evaluate(([t, c]) => { document.documentElement.dataset.theme = t; document.documentElement.dataset.accent = c; }, [tema, cor]);
    await page.waitForTimeout(400);
    const razoes = await palco.evaluate(raiz => {
      const tela = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const luz = (cor: string) => { tela.fillStyle = cor; tela.fillRect(0, 0, 1, 1); const [r, g, b] = [...tela.getImageData(0, 0, 1, 1).data].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
      const fundo = luz(getComputedStyle(raiz.querySelector("section")!).backgroundColor);
      return [...raiz.querySelectorAll("[data-sentido] > i")].map(i => { const b = luz(getComputedStyle(i).backgroundColor); return (Math.max(b, fundo) + 0.05) / (Math.min(b, fundo) + 0.05); });
    });
    expect.soft(Math.min(...razoes), `${tema}, ${cor}: ${razoes.map(r => r.toFixed(2))}`).toBeGreaterThanOrEqual(3);
  }
});

test("em alto contraste, aumento é cheio e queda é vazada", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "só o Chromium simula forced-colors com as cores do sistema");
  await page.emulateMedia({ forcedColors: "active" });
  const palco = await abrir(page, slug), fundo = (id: string) => palco.locator(`[data-parte=${id}] i`).evaluate(e => getComputedStyle(e).backgroundColor);
  expect(await fundo("novas")).not.toBe(await fundo("saidas"));
});

test.describe("toque", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } });
  test("um toque escolhe e a leitura fica; deitado, cada linha tem 44 px", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "o Firefox do Playwright não simula toque");
    const g = grafico(await abrir(page, slug, 1), "Do faturamento ao lucro"), linha = g.locator("[data-parte=nuvem]");
    await linha.tap();
    await expect(leitura(g)).toHaveText("−R$ 96.300");
    expect((await caixa(linha)).height).toBeGreaterThanOrEqual(44);
  });
});
