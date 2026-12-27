import { expect, test, type Locator } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

provarCondicoes("funnel-chart", { exemplo: 3 });

const leitura = (palco: Locator) => palco.locator("[data-texto]").first();
const funil = (palco: Locator) => palco.locator("[data-orientation]").first();

test("no toque, a leitura fica depois de soltar o dedo e a etapa é escolhida", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName === "firefox", "o Firefox do Playwright não simula toque");
  const contexto = await browser.newContext({ hasTouch: true, viewport: { width: 360, height: 800 }, baseURL });
  const page = await contexto.newPage(), palco = await abrir(page, "funnel-chart", 2), f = funil(palco);
  await f.scrollIntoViewIfNeeded();
  const c = (await f.boundingBox())!;
  await page.touchscreen.tap(c.x + c.width * 0.8, c.y + c.height * 0.9);
  await expect(palco.getByText("Mostrando os clientes em Fechados", { exact: false })).toBeVisible();
  await expect(leitura(palco)).toHaveText("45,3%");
  // Cada etapa em pé tem altura para o dedo.
  expect(c.height / 4).toBeGreaterThanOrEqual(44);
  await contexto.close();
});

test("só pelo teclado: anda, escolhe com Enter e o foco continua no gráfico", async ({ page }) => {
  const palco = await abrir(page, "funnel-chart", 2), area = palco.getByRole("group", { name: "Vendas por canal" });
  await area.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(palco.getByText("Mostrando os clientes em Qualificados", { exact: false })).toBeVisible();
  await expect(area).toBeFocused();
  await expect(palco.getByRole("status").first()).toContainText("61,0%, de Contatos para Qualificados, 1.880 saíram");
  await page.keyboard.press("Escape");
  await expect(palco.locator("[data-selected]")).toHaveCount(1);
});

test("a etapa e o desenho dela ficam na mesma altura, e nenhum texto encosta no outro", async ({ page }) => {
  for (const largura of [1280, 320]) {
    await page.setViewportSize({ width: largura, height: 900 });
    for (const exemplo of [0, 1, 2, 3, 4]) {
      const palco = await abrir(page, "funnel-chart", exemplo);
      const erros = await funil(palco).evaluate(f => {
        const emPe = f.dataset.orientation === "vertical", caixas = [...f.querySelectorAll("[data-etapa]")].map(e => e.getBoundingClientRect()), trechos = [...f.querySelectorAll("[data-trecho]")].map(e => e.getBoundingClientRect());
        const inicio = (r: DOMRect) => (emPe ? r.top : r.left);
        const foraDaCaixa = [...f.querySelectorAll<HTMLElement>("[data-etapa] > *")].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline");
        const altas = [...f.querySelectorAll<HTMLElement>("[data-etapa]")].filter(e => e.scrollHeight > e.clientHeight + 1);
        return [...caixas.map((c, i) => Math.abs(inicio(c) - inicio(trechos[i]!)) > 3 ? `etapa ${i}` : ""), ...foraDaCaixa.map(e => e.textContent), ...altas.map(e => e.textContent)].filter(Boolean);
      });
      expect(erros, `${largura}, exemplo ${exemplo + 1}`).toEqual([]);
    }
  }
});

test("em tabela, os mesmos números, com cada etapa em um botão", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const palco = await abrir(page, "funnel-chart", 2);
  await palco.getByRole("button", { name: "Ver em tabela" }).click();
  await palco.getByRole("button", { name: "Fechados" }).click();
  await expect(palco.getByText("Mostrando os clientes em Fechados", { exact: false })).toBeVisible();
  await expect(palco.getByRole("row", { name: /Qualificados/ })).toContainText("61,0% (maior perda)");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
