import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import { createElement } from "react";
import { criarTexto, maus } from "../tests/apoio-markdown";
import { abrir, provarCondicoes } from "./apoio/condicoes";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Banca = any;
const banca = (page: Page, fn: string, ...args: unknown[]) => page.evaluate(([fn, args]) => (window as Banca).banca[fn as string](...(args as unknown[])), [fn, args] as const);

let codigo: Promise<string> | undefined;
/** Uma página vazia com o pacote montado: aqui a spec controla cada pedaço que chega. */
async function abrirBanca(page: Page, servidor = "") {
  codigo ??= build({ entryPoints: ["e2e/apoio/banca-resposta.tsx"], bundle: true, write: false, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" }).then(r => r.outputFiles[0]!.text);
  const js = await codigo;
  await page.route("**/banca-resposta*", r => r.fulfill(r.request().url().endsWith(".js") ? { contentType: "text/javascript; charset=utf-8", body: js }
    : r.request().url().endsWith(".css") ? { path: "dist/estilos.css" }
    : { contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="pt-BR" data-theme="dark"><meta charset="utf-8"><link rel="stylesheet" href="/banca-resposta.css"><body style="margin:0;background:var(--g-bg)"><div id="servidor">${servidor}</div><div id="palco"></div><script src="/banca-resposta.js"></script>` }));
  await page.goto("/banca-resposta");
  await page.waitForFunction(() => "banca" in window);
}

provarCondicoes("streaming-response", { exemplo: 1 });

test("chegando a 100 pedaços por segundo em 720 px, nada pula, nada recua e nenhuma marca aparece crua", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 720, height: 800 });
  await abrirBanca(page);
  const r = await banca(page, "assistir", criarTexto(11).resposta(420), 720);
  expect(r).toMatchObject({ cruas: 0, amostra: "", lado: 0, saltos: [] });
  // Meio pixel é arredondamento do navegador.
  expect(r.recuo).toBeLessThan(0.6);
  expect(r.mexeu).toBeLessThan(0.6);
});

test("conteúdo hostil: nada executa e nada vai à rede", async ({ page }) => {
  const pedidos: string[] = [];
  await abrirBanca(page);
  await page.route(/.*/, r => { pedidos.push(r.request().url()); return r.abort(); });
  await banca(page, "hostis");
  await expect(page.locator("section")).toHaveCount(maus.length);
  await page.waitForTimeout(500);
  expect(pedidos).toEqual([]);
  expect(await page.evaluate(() => (window as Banca).PWN)).toBeUndefined();
  expect(await page.locator("section").locator("img, script, style, iframe, form, meta").count()).toBe(0);
});

test("selecionar e copiar o código inteiro dá o código inteiro", async ({ page }) => {
  await abrirBanca(page);
  const codigo = Array.from({ length: 130 }, (_, i) => `linha ${i}`).join("\n");
  await banca(page, "mostrar", `${"```"}\n${codigo}\n${"```"}`, { status: "success" });
  expect(await page.evaluate(() => { getSelection()!.selectAllChildren(document.querySelector("pre code")!); return getSelection()!.toString().trim(); })).toBe(codigo);
});

test("a página do servidor hidrata sem aviso", async ({ page }) => {
  // O pacote é um módulo do navegador: o desenho do servidor usa o mesmo arquivo.
  const { renderToString } = await import("react-dom/server"), { StreamingResponse } = await import("../dist/index.js") as Banca;
  const props = { content: criarTexto().resposta(300), status: "interrupted" }, avisos: string[] = [];
  page.on("console", m => { if (m.type() === "error") avisos.push(m.text()); });
  await abrirBanca(page, renderToString(createElement(StreamingResponse, props)));
  expect(await banca(page, "hidratar", props)).toEqual([]);
  expect(avisos).toEqual([]);
});

test("parar no meio mantém o texto e oferece continuar; continuar termina a resposta", async ({ page }) => {
  const palco = await abrir(page, "streaming-response");
  await palco.getByRole("button", { name: "Ver chegar" }).click();
  await expect(palco.getByRole("table")).toBeVisible();
  await palco.getByRole("button", { name: "Parar" }).click();
  await expect(palco.locator("p", { hasText: "Você interrompeu a resposta." })).toBeVisible();
  await expect(palco.getByRole("cell", { name: "Padaria Aurora" })).toBeVisible();
  // Pelo teclado: no Safari, clicar em um botão não leva o foco a ele, e não haveria foco para guardar.
  await palco.getByRole("button", { name: "Continuar" }).press("Enter");
  // O botão some, e o foco fica na resposta.
  await expect(palco.locator("[data-status=running]")).toBeFocused();
  await expect(palco.getByRole("link", { name: /manual de cobrança/ })).toBeVisible({ timeout: 20_000 });
  await expect(palco.getByRole("button", { name: "Copiar código" })).toBeVisible();
});
