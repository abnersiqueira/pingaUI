import { expect, test } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

provarCondicoes("trace", { exemplo: 3 });

test.describe("em tela de toque", () => {
  test.use({ hasTouch: true });
  test("trace: linha que abre e ações têm 44 px, e não se sobrepõem", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "o Firefox do Playwright não simula ponteiro grosso");
    await page.setViewportSize({ width: 360, height: 800 });
    const palco = await abrir(page, "trace", 3);
    test.skip(!(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)), "sem ponteiro grosso neste motor");
    const caixas = await palco.locator("button").evaluateAll(bs => bs.map(b => b.getBoundingClientRect()).map(r => ({ x: r.x, y: r.y, r: r.right, b: r.bottom, h: r.height })));
    expect(caixas.length).toBeGreaterThan(5);
    for (const c of caixas) expect(c.h).toBeGreaterThanOrEqual(44);
    for (const [i, a] of caixas.entries()) for (const b of caixas.slice(i + 1)) expect(a.x < b.r - 0.5 && b.x < a.r - 0.5 && a.y < b.b - 0.5 && b.y < a.b - 0.5).toBe(false);
  });
});

test("trace: as oito marcas são diferentes em cinza e paradas", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const palco = await abrir(page, "trace", 3);
  await page.addStyleTag({ content: "* { color: #000 !important; stroke: #000 !important; }" });
  const marcas = palco.locator("svg[data-status]");
  await expect(marcas).toHaveCount(8);
  const fotos = await Promise.all(Array.from({ length: 8 }, async (_, i) => (await marcas.nth(i).screenshot()).toString("base64")));
  expect(new Set(fotos).size).toBe(8);
});

test("trace: duplo clique em Repetir pede uma vez e não cai em Cancelar; o foco fica na etapa", async ({ page }) => {
  const palco = await abrir(page, "trace", 3), etapa = palco.getByRole("listitem").filter({ hasText: "Gerar o boleto" });
  await etapa.getByRole("button", { name: /^Repetir/ }).dblclick();
  await expect(etapa.getByRole("button", { name: /^Cancelar/ })).toBeVisible();
  await expect(etapa).toHaveAttribute("data-status", "running");
  await page.waitForTimeout(900);
  await expect(etapa).toHaveAttribute("data-status", "running");
  await expect(etapa.getByRole("button", { name: /^Gerar o boleto/ })).toBeFocused();
});

test("trace: teclado abre a etapa e chega ao texto que rola; fechado, sai do Tab", async ({ page }) => {
  const palco = await abrir(page, "trace", 4), etapa = palco.getByRole("button", { name: /Consultou cobranças/ });
  await etapa.focus();
  await page.keyboard.press("Enter");
  const saida = palco.getByRole("group", { name: "Saída" });
  await expect(saida).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(saida).toBeFocused();
  await etapa.click();
  await expect(saida).toHaveCount(0);
});

test("trace: 200 etapas agrupadas mostram poucas linhas, e abrir o grupo mostra todas", async ({ page }) => {
  const palco = await abrir(page, "trace", 5);
  expect(await palco.getByRole("listitem").count()).toBeLessThanOrEqual(7);
  await palco.getByRole("button", { name: /^61 etapas concluídas/ }).click();
  expect(await palco.getByRole("listitem").count()).toBeGreaterThan(60);
});
