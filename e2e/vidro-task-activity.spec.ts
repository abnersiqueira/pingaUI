import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { expect, test, type Page } from "@playwright/test";
import type { TaskActivityProps, TaskActivityItem } from "../src";
import { abrir, provarCondicoes } from "./apoio/condicoes";
import { menorContraste } from "./apoio/contraste";
import { terminar } from "./apoio/tempo";

const slug = "task-activity";
provarCondicoes(slug, { exemplo: 1 });

let codigo: Promise<string> | undefined;
async function abrirBanca(page: Page, tema = "dark") {
  codigo ??= build({ entryPoints: ["e2e/apoio/banca-atividade.tsx"], bundle: true, write: false, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" }).then(r => r.outputFiles[0]!.text);
  const js = await codigo;
  // O WebKit do contêiner trava quadros com desfoque: veja e2e/apoio/desfoque.ts.
  const estilos = readFileSync("dist/estilos.css", "utf8"), css = test.info().project.name === "webkit" ? estilos.replace(/([;{](?:-webkit-)?backdrop-filter:)[^;}]+/g, "$1none") : estilos;
  await page.route("**/banca-atividade*", r => r.fulfill(r.request().url().endsWith(".js") ? { contentType: "text/javascript; charset=utf-8", body: js }
    : r.request().url().endsWith(".css") ? { contentType: "text/css; charset=utf-8", body: css }
    : { contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="pt-BR" data-theme="${tema}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/banca-atividade.css"><body style="margin:0;background:var(--g-surface)"><div id="palco"></div><script src="/banca-atividade.js"></script>` }));
  await page.goto("/banca-atividade");
  await page.waitForFunction(() => "banca" in window);
}
type Banca = { banca: { mostrar(t: TaskActivityItem[], p?: Partial<TaskActivityProps>): void; em(v: object): void; avisar(t: string): void; medir(o: object): Promise<Record<string, number>>; pedidos: string[] } };
const mostrar = (page: Page, t: TaskActivityItem[], p?: Partial<TaskActivityProps>) => page.evaluate(([t, p]) => (window as unknown as Banca).banca.mostrar(t, p), [t, p] as const);
const pedidos = (page: Page) => page.evaluate(() => (window as unknown as Banca).banca.pedidos);
const tarefa = (id: string, extra: Partial<TaskActivityItem> = {}): TaskActivityItem => ({ id, title: `Importar ${id}`, status: "running", ...extra });
const peca = (page: Page) => page.locator("[data-placement]");
const caixa = (page: Page) => page.locator("[data-placement] > [data-weight]");
const pilula = (page: Page) => peca(page).locator("button[aria-expanded]");
const linha = (page: Page, id: string) => page.locator(`li[data-id="${id}"]`);
const lugar = async (l: ReturnType<typeof peca>) => (await l.boundingBox())!;
const parar = async (page: Page) => { await page.waitForTimeout(60); await terminar(page); await page.waitForTimeout(40); };

test("tarefa nova entra em cima e não tira do lugar quem está sob o ponteiro, nem na lista que rola", async ({ page }) => {
  await abrirBanca(page);
  const ids = ["a", "b", "c"], ver = (l: string[]) => mostrar(page, l.map(id => tarefa(id)), { open: true });
  await ver(ids);
  await parar(page);
  const alvo = linha(page, "b").getByRole("button");
  await alvo.hover();
  const antes = await lugar(alvo);
  for (const nova of ["d", "e", "f", "g", "h"]) { ids.push(nova); await ver(ids); await parar(page); expect(Math.abs((await lugar(alvo)).y - antes.y), nova).toBeLessThan(1); }
  await alvo.click();
  expect(await pedidos(page)).toEqual(["cancelar b"]);
});

test("linha que andou no toque não recebe o clique que era da outra", async ({ page }) => {
  await abrirBanca(page);
  const ver = (l: string[]) => mostrar(page, l.map(id => tarefa(id)), { open: true });
  await ver(["a", "b", "c"]);
  await parar(page);
  const alvo = await lugar(linha(page, "b").getByRole("button")), x = alvo.x + alvo.width / 2, y = alvo.y + alvo.height / 2;
  await page.mouse.move(5, 5);
  // Sem "c", embaixo, quem estava em cima desce.
  await ver(["a", "b"]);
  await page.mouse.click(x, y);
  expect(await pedidos(page)).toEqual([]);
  await page.waitForTimeout(700);
  await parar(page);
  await page.mouse.click(x, y);
  expect(await pedidos(page)).toEqual(["cancelar a"]);
});

test("teclado: abre, anda, Esc recolhe; a tarefa que some não larga o foco na página", async ({ page }) => {
  await abrirBanca(page);
  await mostrar(page, [tarefa("a", { status: "failed" }), tarefa("b")]);
  await page.getByLabel("Busca").focus();
  await pilula(page).focus();
  await page.keyboard.press("Enter");
  await expect(pilula(page)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  if (test.info().project.name !== "webkit") await expect(linha(page, "a").getByRole("button", { name: /^Tentar/ })).toBeFocused();
  await linha(page, "b").getByRole("button").focus();
  await mostrar(page, [tarefa("a", { status: "failed" })]);
  await expect(page.getByRole("list", { name: "Tarefas" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(pilula(page)).toBeFocused();
  await mostrar(page, []);
  await expect(page.getByLabel("Busca")).toBeFocused();
  await expect(caixa(page)).toHaveCount(0);
});

test("sem cor: cada situação tem desenho e palavra próprios", async ({ page }) => {
  const palco = await abrir(page, slug, 1);
  const vistos = await palco.locator("li[data-status]").evaluateAll(l => l.map(li => `${li.querySelector("svg")!.innerHTML.replace(/ (class|stroke-dasharray)="[^"]*"/g, "")}`));
  expect(new Set(vistos).size).toBe(8);
});

test("contraste de 4,5:1 sobre uma lista densa, nos dois temas, fechada e aberta", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "a medida usa a foto");
  for (const tema of ["dark", "light"]) for (const open of [false, true]) {
    await abrirBanca(page, tema);
    await mostrar(page, [tarefa("a", { status: "failed", detail: "falta a coluna preço" }), tarefa("b", { status: "partial", detail: "12 sem e-mail" }), tarefa("c", { progress: 41, detail: "1.240 de 3.000" }), tarefa("d", { status: "queued" })], { open });
    await parar(page);
    for (const t of await menorContraste(page, caixa(page))) expect(t.contraste, `${tema} ${open} ${t.texto}`).toBeGreaterThanOrEqual(t.texto === "ícone" ? 3 : 4.5);
  }
});

test("no toque, todo botão tem 44 px, e as linhas cabem em 390", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "só o Chromium imita ponteiro grosso");
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, baseURL });
  await abrirBanca(page);
  await mostrar(page, [tarefa("a", { status: "failed", detail: "falta a coluna preço" }), tarefa("b", { status: "partial", actions: [{ label: "Ver", onAction: undefined as never }] }), tarefa("c")], { open: true });
  await parar(page);
  for (const b of await peca(page).getByRole("button").all()) expect((await b.boundingBox())!.height, await b.innerText()).toBeGreaterThanOrEqual(44);
  const c = (await caixa(page).boundingBox())!;
  expect(c.x).toBeGreaterThanOrEqual(15);
  expect(c.x + c.width).toBeLessThanOrEqual(375);
  await page.close();
});

test("exemplo: o envio falha, fica, e tentar de novo continua sem a tabela mudar", async ({ page }) => {
  test.slow();
  const palco = await abrir(page, slug), abre = palco.locator("[data-placement] button[aria-expanded]");
  await abre.click();
  const envio = palco.getByRole("listitem").filter({ hasText: "Enviar aviso de férias" }), tentar = envio.getByRole("button", { name: /^Tentar/ });
  await expect(abre).toContainText("1 falhou", { timeout: 15_000 });
  await page.waitForTimeout(700);
  await tentar.click();
  await expect(envio.getByRole("button", { name: /^Cancelar/ })).toBeVisible();
  await expect(abre).not.toContainText("falhou");
  await expect(envio).toContainText(/(4[1-9]|[5-9]\d)%/, { timeout: 10_000 });
});
