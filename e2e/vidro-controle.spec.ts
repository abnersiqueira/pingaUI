import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";
import { menorContraste } from "./apoio/contraste";
import { semDesfoque } from "./apoio/desfoque";
import { terminar } from "./apoio/tempo";

const CABECALHO = 0, ESTADOS = 1;
// O WebKit não atualiza o estilo lido de quem está com display: none, como a lista por trás da seção aberta.
const preparar = async (palco: Locator) => { await palco.getByRole("button", { name: "Voltar" }).click(); };
provarCondicoes("control-panel", { exemplo: ESTADOS, preparar });

const botao = (palco: Locator) => palco.getByRole("button", { name: "Ajustes rápidos" });
const painel = (page: Page) => page.getByRole("dialog", { name: "Ajustes rápidos" });
const abrirPainel = async (page: Page) => {
  await semDesfoque(page);
  const palco = await abrir(page, "control-panel", CABECALHO);
  await palco.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await botao(palco).click();
  await expect(painel(page)).toBeVisible();
  await terminar(page);
  return { palco, p: painel(page) };
};

test("dois toques: abrir e alternar; o valor novo aparece antes da resposta", async ({ page }) => {
  const { palco, p } = await abrirPainel(page);
  await p.getByText("Disponível para atender").click();
  await expect(p.getByRole("switch", { name: "Disponível" })).not.toBeChecked({ timeout: 300 });
  await expect(p.getByText("Aplicando…")).toBeVisible();
  await expect(palco.getByText("Em pausa")).toBeVisible();
  await expect(p.getByText("Nenhuma conversa nova")).toBeVisible();
});

test("teclado: a seção foca a escolhida, as setas escolhem, Esc volta para a linha e depois fecha", async ({ page }) => {
  const { palco, p } = await abrirPainel(page);
  await p.locator("[data-abre=conta]").focus();
  await page.keyboard.press("Enter");
  await expect(p.getByRole("radio", { name: "Suporte" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(p.getByRole("radio", { name: "Vendas" })).toBeChecked();
  await expect(p.getByRole("radio", { name: "Vendas" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(p.locator("[data-abre=conta]")).toBeFocused();
  await expect(p.locator("[data-abre=conta]")).toContainText("Vendas");
  await page.keyboard.press("ArrowUp");
  await expect(p.locator("[data-abre=conta]")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(p).toHaveCount(0);
  await expect(botao(palco)).toBeFocused();
});

test("o segundo clique de um duplo não aciona o que nasceu embaixo do ponteiro", async ({ page }) => {
  const { p } = await abrirPainel(page);
  const c = (await p.locator("[data-abre=conta]").boundingBox())!;
  await page.mouse.dblclick(c.x + 60, c.y + 24);
  await expect(p.getByRole("radiogroup")).toBeVisible();
  await expect(p.getByRole("radio", { name: "Suporte" })).toBeChecked();
});

test("com pouca altura, abre para o lado e cabe; se nem assim, avisa que rola", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const { palco, p } = await abrirPainel(page);
  const mede = () => p.evaluate(el => [el.scrollHeight - el.clientHeight, el.getBoundingClientRect().top, innerHeight - el.getBoundingClientRect().bottom]);
  const [sobra, cima, baixo] = await mede();
  expect(sobra).toBeLessThanOrEqual(1);
  expect(Math.min(cima!, baixo!)).toBeGreaterThanOrEqual(0);
  await expect(p.locator(".lucide-chevron-down")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(p).toHaveCount(0);
  await page.setViewportSize({ width: 844, height: 300 });
  await botao(palco).evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await botao(palco).click();
  await terminar(page);
  expect((await p.boundingBox())!.height).toBeGreaterThan(270);
  const seta = p.locator(".lucide-chevron-down");
  await expect(seta).toBeInViewport();
  await p.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(seta).toBeHidden();
});

test("a falha volta ao valor, e diz o motivo na própria linha", async ({ page }) => {
  const palco = await abrir(page, "control-panel", ESTADOS), tentar = palco.getByRole("group", { name: "Experimente" });
  const chave = tentar.getByRole("switch"), faixa = tentar.getByRole("slider");
  await chave.click();
  await expect(chave).toBeChecked();
  await expect(tentar.getByText("Aplicando…")).toBeVisible();
  await expect(tentar.getByText("Não mudou. O servidor recusou.")).toBeVisible();
  await expect(chave).not.toBeChecked();
  await faixa.focus();
  await page.keyboard.press("ArrowRight");
  await expect(faixa).toHaveAttribute("aria-valuenow", "5");
  await expect(faixa).toHaveAttribute("aria-valuenow", "4");
});

test("a faixa anda com o ponteiro e só manda ao soltar", async ({ page }) => {
  const palco = await abrir(page, "control-panel", ESTADOS), tentar = palco.getByRole("group", { name: "Experimente" }), faixa = tentar.getByRole("slider");
  await tentar.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const t = (await faixa.boundingBox())!;
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await page.mouse.move(t.x + t.width / 2 + 60, t.y + t.height / 2, { steps: 5 });
  const valor = Number(await faixa.getAttribute("aria-valuenow"));
  expect(valor).toBeGreaterThan(5);
  await expect(tentar.locator("[id$=v]").getByText(String(valor), { exact: true })).toBeVisible();
  await page.waitForTimeout(300);
  await expect(tentar.getByText("Aplicando…")).toHaveCount(0);
  await page.mouse.up();
  await expect(tentar.getByText("Aplicando…")).toBeVisible();
});

for (const tema of ["light", "dark"]) test(`legível sobre a lista de conversas, no ${tema}`, async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "a medida lê a foto da tela");
  const palco = await abrir(page, "control-panel", CABECALHO);
  await palco.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await botao(palco).click();
  await painel(page).getByRole("button", { name: tema === "light" ? "Claro" : "Escuro" }).click();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(700);
  const lidos = await menorContraste(page, painel(page));
  expect(lidos.length).toBeGreaterThan(12);
  expect(lidos.filter(l => l.contraste < (l.texto === "ícone" ? 3 : 4.5))).toEqual([]);
});

test.describe("no celular", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });
  test("cabe na tela, com alvos de 44 px", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "o Firefox do Playwright não imita (pointer: coarse)");
    const { p } = await abrirPainel(page), c = (await p.boundingBox())!;
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(390);
    expect(await p.locator("button, label").evaluateAll(l => l.map(b => b.getBoundingClientRect()).filter(r => r.height < 43.5 || r.width < 43.5).length)).toBe(0);
    const [linhas, tema] = await p.getByRole("group", { name: /^(Linhas|Tema)$/ }).evaluateAll(l => l.map(g => g.getBoundingClientRect().toJSON()));
    expect(tema.top - linhas.bottom, "as duas escolhas não se encostam").toBeGreaterThanOrEqual(8);
  });
});
