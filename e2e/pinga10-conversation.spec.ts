import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { abrir, provarCondicoes } from "./apoio/condicoes";

// Uma página só com a conversa: os testes de rolagem precisam mandar em cada mensagem, sem o resto da vitrine.
const app = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Conversation } from "pinga";
const P = "pedido entrega amanhã cliente boleto endereço confirmar atendimento sistema produto troca prazo valor nota fiscal cadastro".split(" ");
let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
const frase = n => Array.from({ length: n }, () => P[Math.floor(r() * P.length)]).join(" ") + ".";
const criar = i => ({ id: "m" + i, role: i % 2 ? "assistant" : "user", createdAt: 1766500000000 + i * 40000, content: "#" + i + "# " + Array.from({ length: r() < .6 ? 1 : 3 }, () => frase(3 + Math.floor(r() * r() * 70))).join("\\n\\n") });
const lab = window.lab = { desenhos: {}, controles: { current: null }, gerar: (n, de = 0) => { s = 7 + de; return Array.from({ length: n }, (_, k) => criar(de + k)); }, criar };
const desenhar = m => { lab.desenhos[m.id] = (lab.desenhos[m.id] ?? 0) + 1; return <p style={{ margin: 0 }}>{m.content}</p>; };
const App = () => {
  const [p, setP] = useState({ messages: lab.gerar(window.N ?? 5000), pe: 60 });
  lab.p = p;
  lab.set = novo => flushSync(() => setP(a => ({ ...a, ...(typeof novo === "function" ? novo(a) : novo) })));
  const { pe, ...resto } = p;
  return <div style={{ height: window.ALTURA ?? 700 }}><Conversation conversationId="c" title="Teste" renderMessage={desenhar} controls={lab.controles} composer={<div style={{ height: pe }}><textarea aria-label="Mensagem" /></div>} {...resto} /></div>;
};
lab.rolo = () => document.querySelector("[role=group][aria-label=Mensagens]");
lab.falta = () => { const e = lab.rolo(); return e.scrollHeight - e.clientHeight - e.scrollTop; };
lab.linha = i => document.querySelector('[data-linha="m' + i + '"]');
lab.topo = i => lab.linha(i).getBoundingClientRect().top;
// Mede depois de pintar: dentro do quadro, as correções ainda não rodaram.
lab.quadro = () => new Promise(ok => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); c.port2.postMessage(0); }));
lab.token = t => lab.set(a => ({ messages: [...a.messages.slice(0, -1), { ...a.messages.at(-1), content: a.messages.at(-1).content + t }] }));
lab.responder = () => lab.set(a => ({ messages: [...a.messages, { ...criar(a.messages.length + 1), id: "r" + a.messages.length, role: "assistant", content: "", status: "running" }] }));
/** A primeira linha inteira à vista. */
lab.lendo = () => { const y = lab.rolo().getBoundingClientRect().top; return Number([...document.querySelectorAll("[data-linha]")].find(l => l.getBoundingClientRect().top >= y).dataset.linha.slice(1)); };
createRoot(document.getElementById("app")).render(<App />);`;

let pacote: { js: string; css: string };
test.beforeAll(async () => {
  const js = (await build({
    stdin: { contents: app, resolveDir: process.cwd(), loader: "tsx" }, bundle: true, format: "iife", minify: true, write: false, jsx: "automatic", logLevel: "error",
    alias: { pinga: resolve("dist/index.js") }, define: { "process.env.NODE_ENV": '"production"' },
  })).outputFiles[0]!.text;
  pacote = { js, css: readFileSync("dist/estilos.css", "utf8") };
});

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const lab: any;
const montar = async (page: Page, { n = 5000, altura = 700 } = {}) => {
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><style>${pacote.css} body{margin:0}</style><div id="app"></div>`);
  await page.evaluate(([n, altura]) => { Object.assign(window, { N: n, ALTURA: altura }); }, [n, altura]);
  await page.addScriptTag({ content: pacote.js });
  await page.waitForSelector("[data-linha]");
  await page.waitForTimeout(150);
};
const subir = async (page: Page, px: number, vezes = 1) => {
  await page.mouse.move(400, 300);
  for (let i = 0; i < vezes; i++) { await page.mouse.wheel(0, -px); await page.waitForTimeout(30); }
};
/** Roda `passo` uma vez por quadro e devolve o maior desvio da linha que a pessoa está lendo e da seguinte, que também anda se a primeira mudar de altura. */
const desvio = (page: Page, vezes: number, passo: string) => page.evaluate(async ([vezes, passo]) => {
  const i = lab.lendo(), vistas = [i, i + 1].filter(k => lab.linha(k)).map(k => [k, lab.topo(k)] as const), fazer = new Function("i", passo as string);
  let pior = 0;
  const medir = async () => { await lab.quadro(); for (const [k, antes] of vistas) pior = Math.max(pior, Math.abs(lab.topo(k) - antes)); };
  for (let k = 0; k < (vezes as number); k++) { fazer(k); await medir(); }
  for (let k = 0; k < 20; k++) await medir();
  return pior;
}, [vezes, passo] as const);

test("5.000 mensagens: abre no fim, com até 40 linhas montadas, também depois de rolar", async ({ page }) => {
  await montar(page);
  const ver = () => page.evaluate(() => ({ linhas: document.querySelectorAll("[data-linha]").length, falta: lab.falta(), ultima: !!lab.linha(4999) }));
  const aberta = await ver();
  expect(aberta.linhas).toBeLessThanOrEqual(40);
  expect(aberta.falta).toBeLessThanOrEqual(1);
  expect(aberta.ultima).toBe(true);
  await subir(page, 900, 12);
  expect((await ver()).linhas).toBeLessThanOrEqual(40);
});

test("lendo acima, 200 tokens não movem a leitura, e o botão diz o que chegou", async ({ page }) => {
  await montar(page);
  await page.evaluate(() => lab.responder());
  await subir(page, 300, 6);
  await page.waitForTimeout(400);
  expect(await desvio(page, 200, "lab.token('palavra que chega ')")).toBeLessThan(1);
  await expect(page.getByRole("button", { name: "Resposta chegando" })).toBeVisible();
  await page.evaluate(() => lab.set((a: any) => ({ messages: [...a.messages.slice(0, -1), { ...a.messages.at(-1), status: "success" }, { ...lab.criar(9001), role: "operator" }, { ...lab.criar(9003), role: "operator" }] })));
  await page.getByRole("button", { name: "2 novas mensagens" }).click();
  await expect.poll(() => page.evaluate(() => lab.falta())).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: /novas/ })).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement === lab.rolo())).toBe(true);
});

test("rodar para cima durante o streaming solta na hora, mesmo de 4 em 4 px", async ({ page }) => {
  await montar(page);
  await page.evaluate(() => { lab.responder(); lab.t = setInterval(() => lab.token("palavra que chega "), 10); });
  await page.waitForTimeout(300);
  await subir(page, 4, 20);
  await page.waitForTimeout(200);
  const [antes, meio] = await page.evaluate(async () => { const a = lab.rolo().scrollTop; await new Promise(r => setTimeout(r, 500)); return [a, lab.rolo().scrollTop]; });
  expect(meio).toBe(antes);
  expect(await page.evaluate(() => lab.falta())).toBeGreaterThan(60);
  await page.evaluate(() => clearInterval(lab.t));
});

test("pelo teclado: Page Up solta, End volta a seguir", async ({ page }) => {
  await montar(page);
  await page.evaluate(() => lab.rolo().focus());
  await page.keyboard.press("PageUp");
  await expect(page.getByRole("button", { name: "Ir para o fim" })).toBeVisible();
  await page.waitForTimeout(400);
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: "Ir para o fim" })).toHaveCount(0);
  await page.evaluate(async () => { lab.responder(); for (let k = 0; k < 40; k++) { lab.token("palavra "); await lab.quadro(); } });
  expect(await page.evaluate(() => lab.falta())).toBeLessThanOrEqual(1);
});

test("carregar 50 antigas com a rolagem em 0: a leitura não sai do lugar", async ({ page }) => {
  await montar(page, { n: 300 });
  // Todas da mesma pessoa: a primeira da tela tem nome, e não pode perdê-lo quando as antigas entram.
  await page.evaluate(() => { lab.ana = (n: number, de: number) => lab.gerar(n, de).map((m: any) => ({ ...m, role: "operator", author: { name: "Ana" } })); });
  await page.evaluate(() => lab.set({ conversationId: "ana", hasOlder: true, messages: lab.ana(300, 1000), onLoadOlder: () => { lab.pediu = (lab.pediu ?? 0) + 1; } }));
  // Por quadros, não por tempo: ir ao fim e voltar a 0 antes do primeiro quadro não gera rolagem no WebKit.
  await page.evaluate(async () => { for (let k = 0; k < 4; k++) await lab.quadro(); });
  await page.evaluate(async () => { lab.rolo().dispatchEvent(new WheelEvent("wheel", { deltaY: -1 })); lab.rolo().scrollTop = 0; await new Promise(r => setTimeout(r, 500)); });
  expect(await page.evaluate(() => [lab.rolo().scrollTop, lab.pediu])).toEqual([0, 1]);
  expect(await desvio(page, 1, "lab.set(a => ({ messages: [...lab.ana(50, 950), ...a.messages] }))")).toBeLessThan(1);
  expect(await page.evaluate(() => lab.p.messages.length)).toBe(350);
  await expect(page.getByRole("button", { name: /nov/ })).toHaveCount(0);
});

test("a entrada cresce 140 px e o fim continua à vista; quem lê acima não é puxado", async ({ page }) => {
  await montar(page);
  await page.evaluate(async () => { lab.set({ pe: 200 }); await lab.quadro(); });
  expect(await page.evaluate(() => lab.falta())).toBeLessThanOrEqual(1);
  await page.evaluate(() => lab.set({ pe: 60 }));
  await subir(page, 300, 4);
  await page.waitForTimeout(300);
  expect(await desvio(page, 1, "lab.set({ pe: 200 })")).toBeLessThan(1);
});

test("o PDF de 300 mensagens traz a primeira e a última", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "só o Chromium gera PDF");
  await montar(page, { n: 300 });
  const pdf = await page.evaluate(async () => {
    dispatchEvent(new Event("beforeprint"));
    const todas = document.querySelectorAll("[data-linha]").length;
    dispatchEvent(new Event("afterprint"));
    await lab.quadro();
    return { todas, depois: document.querySelectorAll("[data-linha]").length };
  });
  expect(pdf.todas).toBe(300);
  expect(pdf.depois).toBeLessThan(40);
  // A folha tem de caber tudo: uma página só seria a lista cortada na altura da tela.
  const paginas = (await page.pdf({ format: "A4" })).toString("latin1").match(/\/Type\s*\/Page[^s]/g)!.length;
  expect(paginas).toBeGreaterThan(15);
});

test("a busca acha a mensagem no meio de 5.000, leva até ela e pinta o texto", async ({ page }) => {
  await montar(page);
  await page.getByRole("button", { name: "Buscar na conversa" }).click();
  await page.getByRole("searchbox").fill("#1234#");
  await expect(page.getByText("1 de 1").first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => { const l = lab.linha(1234)?.getBoundingClientRect(), r = lab.rolo().getBoundingClientRect(); return !!l && l.top < r.bottom && l.bottom > r.top; })).toBe(true);
  expect(await page.evaluate(() => typeof Highlight === "undefined" || (CSS as any).highlights.get("g-conversation")?.size === 1)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Buscar na conversa" })).toBeFocused();
});

test("no toque, em 320 px, tudo tem 44 px e um e-mail longo não sai da tela", async ({ browser, browserName }) => {
  test.skip(browserName === "firefox", "o Firefox do Playwright não simula toque");
  const contexto = await browser.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }), page = await contexto.newPage();
  await montar(page, { n: 20, altura: 600 });
  await page.evaluate(() => lab.set((a: any) => ({ onEdit() {}, onRegenerate() {}, onFeedback() {}, search: true, avatars: true, messages: [...a.messages,
    { ...lab.criar(20), id: "longa", content: "financeiro.contas.a.receber.departamento@empresa-exemplo.com.br" }, { ...lab.criar(21), id: "falha", status: "error", author: { name: "x".repeat(60) } }] })));
  // Falhou uma vez com a máquina ocupada: espera assentar e, se falhar, diz qual botão.
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll("#app button")].map(b => ({ nome: b.getAttribute("aria-label") ?? b.textContent, r: b.getBoundingClientRect() })).filter(({ r }) => r.width < 44 || r.height < 44).map(({ nome, r }) => `${nome} ${r.width}x${r.height}`))).toEqual([]);
  expect(await page.evaluate(() => { const e = lab.rolo(); return e.scrollWidth - e.clientWidth; })).toBe(0);
  expect(await page.evaluate(() => [...document.querySelectorAll("#app *")].filter(e => (e as HTMLElement).checkVisibility() && !e.closest("[class*=srOnly]") && e.getBoundingClientRect().right > 321).length)).toBe(0);
  await contexto.close();
});

test("o exemplo responde, para e tenta de novo", async ({ page }) => {
  const palco = await abrir(page, "conversation");
  await palco.getByRole("textbox", { name: "Mensagem" }).fill("Mande o resumo");
  await palco.getByRole("button", { name: "Enviar" }).click();
  await expect(palco.getByText("Mande o resumo")).toBeVisible();
  await expect(palco.getByText("Respondendo").first()).toBeVisible();
  await palco.getByRole("button", { name: "Parar" }).click();
  await expect(palco.getByText("Você interrompeu a resposta.").first()).toBeVisible();
  await palco.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(palco.getByText(/Esta é uma resposta de exemplo.*digitando\./).first()).toBeVisible({ timeout: 20_000 });
});

provarCondicoes("conversation");
