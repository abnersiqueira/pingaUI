import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { abrir, provarCondicoes } from "./apoio/condicoes";
import { menorContraste } from "./apoio/contraste";
import { semDesfoque } from "./apoio/desfoque";
import { terminar } from "./apoio/tempo";

const slug = "split-view";
provarCondicoes(slug);
test.describe("os três modos", () => {
  test.beforeEach(async ({ page, browserName }) => { if (browserName === "webkit") await semDesfoque(page); });
  provarCondicoes(slug, { exemplo: 1 });
});
test.describe("todos os estados", () => provarCondicoes(slug, { exemplo: 2 }));

let codigo: Promise<string> | undefined;
const COLUNA = { width: 1200, height: 640 }, GAVETA = { width: 800, height: 640 }, CHEIA = { width: 390, height: 640 };
const banca = async (page: Page, tela: { width: number; height: number }, busca = "", { tema = "dark", dir = "ltr" } = {}) => {
  codigo ??= build({ entryPoints: ["e2e/apoio/banca-split.tsx"], bundle: true, write: false, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" }).then(r => r.outputFiles[0]!.text);
  // O WebKit do contêiner trava quadros com desfoque na página: veja apoio/desfoque.ts.
  const js = await codigo, css = readFileSync("dist/estilos.css", "utf8");
  await page.setViewportSize(tela);
  await page.route("**/banca-split*", r => r.fulfill(r.request().url().endsWith(".js") ? { contentType: "text/javascript; charset=utf-8", body: js }
    : r.request().url().endsWith(".css") ? { contentType: "text/css; charset=utf-8", body: test.info().project.name === "webkit" ? css.replace(/([;{](?:-webkit-)?backdrop-filter):blur\([^;}]+/g, "$1:none") : css }
    : { contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="pt-BR" dir="${dir}" data-theme="${tema}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/banca-split.css"><body style="margin:0;background:var(--g-bg)"><div id="palco"></div><script src="/banca-split.js"></script>` }));
  await page.goto(`/banca-split?${busca}`);
  await expect(raiz(page)).toBeVisible();
};
const raiz = (page: Page) => page.locator("[data-mode]");
const painel = (page: Page) => page.locator("section[data-state]");
const lista = (page: Page) => page.locator("[role=group][aria-label=Lista]");
const linha = (page: Page, n: number) => page.getByRole("button", { name: `Abrir ${n}`, exact: true });
const caixa = (page: Page) => painel(page).evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.left, w: r.width }; });

test("mudar de modo não remonta: texto, seleção, rolagem e foco continuam, também redimensionando quadro a quadro", async ({ page }) => {
  await banca(page, COLUNA, "linhas=100");
  await linha(page, 3).click();
  const campo = page.locator("input[name=c8]");
  await campo.click();
  await campo.fill("rascunho no meio do caminho");
  const antes = await campo.evaluate(el => {
    const i = el as HTMLInputElement, corpo = i.closest("section")!.querySelector("header")!.nextElementSibling as HTMLElement;
    Object.assign(window, { no: i, corpo });
    i.setSelectionRange(4, 9);
    corpo.scrollTop = 260;
    return corpo.scrollTop;
  });
  expect(antes).toBeGreaterThan(200);
  const ler = () => page.evaluate(() => {
    const { no, corpo, montagens } = window as unknown as { no: HTMLInputElement; corpo: HTMLElement; montagens: number };
    return { montagens, vivo: no.isConnected, valor: no.value, foco: document.activeElement === no, selecao: [no.selectionStart, no.selectionEnd], rolagem: Math.round(corpo.scrollTop) };
  });
  const igual = { montagens: 1, vivo: true, valor: "rascunho no meio do caminho", foco: true, selecao: [4, 9], rolagem: antes };
  for (const [tela, modo] of [[GAVETA, "drawer"], [CHEIA, "full"], [GAVETA, "drawer"], [COLUNA, "column"], [CHEIA, "full"], [COLUNA, "column"]] as const) {
    await page.setViewportSize(tela);
    await expect(raiz(page)).toHaveAttribute("data-mode", modo);
    expect(await ler(), modo).toEqual(igual);
  }
  await raiz(page).evaluate(async el => { for (let w = 1200; w > 380; w -= 41) { (el as HTMLElement).style.width = `${w}px`; await new Promise(requestAnimationFrame); } (el as HTMLElement).style.width = ""; });
  expect(await ler()).toEqual(igual);
  await page.keyboard.type("!");
  expect((await ler()).valor).toBe("rasc!no meio do caminho");
});

test("gaveta: por cima da lista, sem véu, e a lista continua clicável", async ({ page }) => {
  await banca(page, GAVETA);
  await linha(page, 2).click();
  await expect(painel(page)).toHaveAttribute("data-weight", "thick");
  await terminar(page);
  expect(await caixa(page)).toEqual({ x: 440, w: 360 });
  expect(await lista(page).evaluate(el => el.clientWidth)).toBeGreaterThan(770);
  await linha(page, 4).click();
  await expect(page.getByRole("region", { name: "Pedido 4" })).toBeVisible();
  await expect(linha(page, 4)).toBeFocused();
  await page.keyboard.press("F6");
  await expect(painel(page)).toBeFocused();
  // Tab passa do último controle e sai da gaveta.
  await page.getByRole("button", { name: "Salvar" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "depois" })).toBeFocused();
});

test("arrastar com algo não salvo devolve a gaveta e pergunta", async ({ page }) => {
  await banca(page, GAVETA, "pergunta");
  await linha(page, 2).click();
  await page.locator("input[name=c1]").fill("novo");
  await terminar(page);
  await page.mouse.move(520, 26);
  await page.mouse.down();
  await page.mouse.move(760, 26, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Continuar editando" })).toBeFocused();
  await terminar(page);
  expect((await caixa(page)).x).toBe(440);
  await page.keyboard.press("Escape");
  await expect(page.locator("input[name=c1]")).toHaveValue("novo");
  await expect(page.getByRole("button", { name: "Continuar editando" })).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
});

test("tela cheia: cobre a lista, o foco entra, e Voltar o devolve à linha, com a rolagem no lugar", async ({ page }) => {
  await banca(page, CHEIA, "linhas=200");
  await linha(page, 90).evaluate(el => el.scrollIntoView({ block: "center" }));
  const rolagem = () => lista(page).evaluate(el => Math.round(el.scrollTop)), antes = await rolagem();
  await linha(page, 90).click();
  await expect(painel(page)).toBeFocused();
  await terminar(page);
  expect(await caixa(page)).toEqual({ x: 0, w: 390 });
  await page.getByRole("button", { name: "Voltar" }).click();
  await expect(linha(page, 90)).toBeFocused();
  await expect(painel(page)).toHaveCount(0);
  expect(await rolagem()).toBe(antes);
});

test("clique duplo em Voltar ou Fechar não abre a linha que estava embaixo", async ({ page }) => {
  for (const tela of [CHEIA, GAVETA, COLUNA]) {
    await banca(page, tela, "aberto=700");
    // Uma linha que ocupa a largura toda, para haver o que acertar.
    await page.addStyleTag({ content: "tr button{position:absolute;left:0;right:0;opacity:.2}td{position:static}" });
    const { x, y, width, height } = (await painel(page).getByRole("button").first().boundingBox())!;
    await page.mouse.dblclick(x + width / 2, y + height / 2, { delay: 20 });
    await expect(painel(page), String(tela.width)).toHaveCount(0);
  }
});

test("divisor: segue o ponteiro, para nos limites, avisa uma vez, e Esc devolve", async ({ page }) => {
  await banca(page, COLUNA, "aberto=1&linhas=60");
  const avisos = () => page.evaluate(() => (window as unknown as { avisos: number[] }).avisos), pegar = async () => { const { x } = await caixa(page); await page.mouse.move(x + 3, 320); await page.mouse.down(); return x + 3; };
  let x = await pegar();
  await page.mouse.move(x - 50, 320, { steps: 5 });
  await expect.poll(async () => (await caixa(page)).w).toBe(410);
  expect(await avisos()).toEqual([]);
  // A lista só se ajeita ao soltar.
  const larguraDaLista = () => lista(page).evaluate(el => (el as HTMLElement).offsetWidth);
  expect(await larguraDaLista()).toBe(840);
  await page.mouse.move(x - 400, 320, { steps: 5 });
  await expect.poll(async () => (await caixa(page)).w).toBe(480);
  await page.mouse.up();
  expect(await larguraDaLista()).toBe(720);
  expect(await page.evaluate(() => getSelection()!.toString())).toBe("");
  expect(await avisos()).toEqual([480]);
  await expect(page.getByRole("separator")).toHaveAttribute("aria-valuenow", "480");
  x = await pegar();
  await page.mouse.move(x + 90, 320, { steps: 3 });
  await expect.poll(async () => (await caixa(page)).w).toBe(390);
  await page.keyboard.press("Escape");
  expect((await caixa(page)).w).toBe(480);
  await page.mouse.up();
  expect(await avisos()).toEqual([480]);
  await page.getByRole("separator").dblclick();
  expect((await caixa(page)).w).toBe(360);
});

test("da direita para a esquerda, tudo se espelha", async ({ page }) => {
  await banca(page, COLUNA, "aberto=1&linhas=60", { dir: "rtl" });
  expect((await caixa(page)).x).toBe(0);
  await page.getByRole("separator").focus();
  await page.keyboard.press("ArrowRight");
  expect((await caixa(page)).w).toBe(376);
  await page.setViewportSize(GAVETA);
  await expect(raiz(page)).toHaveAttribute("data-mode", "drawer");
  expect((await caixa(page)).x).toBe(0);
  await page.mouse.move(250, 26);
  await page.mouse.down();
  await page.mouse.move(60, 26, { steps: 4 });
  await expect.poll(async () => Math.round((await caixa(page)).x)).toBe(-190);
  await page.mouse.up();
  await expect(painel(page)).toHaveCount(0);
});

test("Esc na janela aberta de dentro da gaveta fecha só a janela", async ({ page }) => {
  await banca(page, GAVETA, "aberto=1&linhas=20");
  await page.getByRole("button", { name: "Abrir janela" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(painel(page)).toHaveAttribute("data-state", "open");
  await page.keyboard.press("Escape");
  await expect(painel(page)).toHaveCount(0);
});

for (const tema of ["dark", "light"]) test(`gaveta sobre a tabela: 4,5:1 no tema ${tema}`, async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "a medida depende do desfoque pintado");
  await banca(page, GAVETA, "aberto=3", { tema });
  const ruins = (await menorContraste(page, painel(page))).filter(t => t.contraste < (t.texto === "ícone" ? 3 : 4.5));
  expect(ruins).toEqual([]);
});

test("toque: 44 px em fechar e no divisor", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "só o Chromium imita ponteiro grosso");
  const contexto = await browser.newContext({ hasTouch: true, isMobile: true, viewport: COLUNA, baseURL }), page = await contexto.newPage();
  await banca(page, COLUNA, "aberto=1&linhas=20");
  const f = (await page.getByRole("button", { name: "Fechar" }).boundingBox())!;
  expect([f.width, f.height]).toEqual([44, 44]);
  expect(await page.getByRole("separator").evaluate(el => { const s = getComputedStyle(el, "::before"); return [parseFloat(s.width), parseFloat(s.height)]; })).toEqual([45, 88]);
  await contexto.close();
});

test("exemplo da vitrine: editar, tentar trocar, descartar e abrir o outro", async ({ page }) => {
  const palco = await abrir(page, slug);
  await palco.getByRole("button", { name: "1041", exact: true }).click();
  await palco.getByLabel("Cliente").fill("Farmácia do Largo Filial");
  await palco.getByRole("button", { name: "1039", exact: true }).click();
  await palco.getByRole("button", { name: "Descartar" }).click();
  await expect(palco.getByRole("region", { name: "Pedido 1039" })).toBeVisible();
  await expect(palco.getByRole("button", { name: "1039", exact: true })).toBeFocused();
});
