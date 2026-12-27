import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { menorContraste } from "./apoio/contraste";

// A conversa com a nossa entrada, sozinha na página: aqui importa cada pixel embaixo das duas barras.
const app = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Conversation, MessageInput } from "pinga";
const T = ["Quando chega meu pedido?", "O pedido saiu para entrega hoje de manhã e chega até as 18h. Se ninguém estiver em casa, o entregador tenta de novo amanhã.\\n\\nSe quiser, eu aviso quando ele estiver perto.", "E se eu quiser trocar o endereço?", "Dá para trocar enquanto o pacote não sai do centro de distribuição."];
const criar = i => ({ id: "m" + i, role: i % 2 ? "assistant" : "user", createdAt: 1766500000000 + i * 60000, content: T[i % 4] });
const lab = window.lab = { controles: { current: null }, criar, gerar: n => Array.from({ length: n }, (_, i) => criar(i)), quando: (id, k, label = "Momento " + k) => ({ id: "x" + k, messageId: "m" + id, label, kind: ["handoff", "approval", "note", "file", "unread"][k % 5] }) };
const App = () => {
  const [p, setP] = useState({ messages: lab.gerar(window.N ?? 300) }), { entrada, ...resto } = p;
  lab.set = novo => flushSync(() => setP(a => ({ ...a, ...(typeof novo === "function" ? novo(a) : novo) })));
  return <div style={{ height: "100dvh" }}><Conversation conversationId="c" title="Marina Costa" controls={lab.controles} onRetry={() => {}} composer={<MessageInput onSend={() => {}} onUpload={async () => ({})} {...entrada} />} {...resto} /></div>;
};
lab.rolo = () => document.querySelector("[role=group][aria-label=Mensagens]");
lab.falta = () => { const e = lab.rolo(); return e.scrollHeight - e.clientHeight - e.scrollTop; };
lab.linha = i => document.querySelector('[data-linha="m' + i + '"]');
lab.barras = () => [document.querySelector("header").parentElement.getBoundingClientRect().bottom, document.querySelector("[data-mode]").getBoundingClientRect().top];
/** Quanto falta para a última mensagem ficar inteira acima da entrada. Negativo: sobra. */
lab.coberta = () => { const l = [...document.querySelectorAll("[data-linha]")].at(-1); return l.getBoundingClientRect().bottom - lab.barras()[1]; };
lab.lendo = () => { const y = lab.barras()[0]; return Number([...document.querySelectorAll("[data-linha]")].find(l => l.getBoundingClientRect().top >= y).dataset.linha.slice(1)); };
lab.quadro = () => new Promise(ok => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); c.port2.postMessage(0); }));
/** O pior de \`medir\` em cada quadro enquanto \`fazer\` roda. */
lab.pior = async (medir, fazer, quadros = 20) => { let pior = -Infinity, fim = false; const volta = Promise.resolve(fazer()).then(() => { fim = true; }); for (let k = 0; k < quadros || !fim; k++) { await lab.quadro(); pior = Math.max(pior, medir()); } await volta; return pior; };
lab.escrever = texto => { const a = document.querySelector("textarea"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(a, texto); a.dispatchEvent(new Event("input", { bubbles: true })); };
lab.arquivo = () => { const e = document.querySelector("input[type=file]"), d = new DataTransfer(); d.items.add(new File(["x"], "comprovante.pdf", { type: "application/pdf" })); e.files = d.files; e.dispatchEvent(new Event("change", { bubbles: true })); };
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
const montar = async (page: Page, { n = 300, tema = "light", props = {} as Record<string, unknown> } = {}) => {
  await page.setContent(`<!doctype html><html data-theme="${tema}"><meta name="viewport" content="width=device-width"><style>${pacote.css} body{margin:0;background:var(--g-bg)}</style><div id="app"></div>`);
  await page.evaluate(n => { Object.assign(window, { N: n }); }, n);
  await page.addScriptTag({ content: pacote.js });
  await page.waitForSelector("[data-linha]");
  if (Object.keys(props).length) await page.evaluate(p => lab.set(p), props);
  await page.waitForTimeout(150);
};
const irPara = async (page: Page, i: number) => { await page.evaluate(i => lab.controles.current.scrollToMessage(`m${i}`), i); await page.waitForTimeout(250); };
const dentroDasBarras = (page: Page, i: number) => page.evaluate(i => { const l = lab.linha(i)?.getBoundingClientRect(), [topo, fundo] = lab.barras(); return !!l && l.top >= topo - 1 && l.bottom <= fundo + 1; }, i);
const trilho = (page: Page) => page.getByRole("toolbar", { name: "Momentos da conversa" });
const seis = Array.from({ length: 6 }, (_, i) => `linha ${i + 1}`).join("\n");

const crescer: [string, string][] = [["de uma para seis linhas", `lab.escrever(${JSON.stringify(seis)})`], ["de seis para uma", "lab.escrever('')"], ["com um anexo", "lab.arquivo()"], ["com um erro de atualização no alto", "lab.set({ error: new Error('x') })"], ["sem o erro", "lab.set({ error: undefined })"]];
test("no fim, a entrada cresce, encolhe e ganha anexo, e a última mensagem nunca fica embaixo dela", async ({ page }) => {
  await montar(page);
  for (const [nome, passo] of crescer) {
    const [falta, coberta] = await page.evaluate(async passo => { let c = -Infinity; const f = await lab.pior(() => { c = Math.max(c, lab.coberta()); return Math.abs(lab.falta()); }, new Function(passo)); return [f, c]; }, passo);
    expect(falta, nome).toBeLessThanOrEqual(1);
    expect(coberta, nome).toBeLessThanOrEqual(-11);
  }
});

test("lendo no meio, nada disso move a leitura 1 px", async ({ page }) => {
  await montar(page);
  await irPara(page, 150);
  await page.evaluate(() => { const r = lab.rolo(); r.dispatchEvent(new WheelEvent("wheel", { deltaY: -1 })); r.scrollTop -= 40; });
  await page.waitForTimeout(300);
  for (const [nome, passo] of crescer) {
    expect(await page.evaluate(async passo => { const i = lab.lendo() + 1, topo = () => lab.linha(i).getBoundingClientRect().top, antes = topo(); return lab.pior(() => Math.abs(topo() - antes), new Function(passo)); }, passo), nome).toBeLessThan(1);
  }
});

test("o teclado do celular leva a entrada e o fim da conversa junto", async ({ browser, browserName }) => {
  test.skip(browserName === "firefox", "o Firefox do Playwright não simula toque");
  const contexto = await browser.newContext({ viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true }), page = await contexto.newPage();
  await page.goto("about:blank");
  await page.evaluate(() => {
    const v = Object.assign(new EventTarget(), { offsetTop: 0, offsetLeft: 0, height: innerHeight, width: innerWidth, scale: 1 });
    Object.defineProperty(window, "visualViewport", { configurable: true, value: v });
    Object.assign(window, { teclado: (h: number) => { v.height = innerHeight - h; v.dispatchEvent(new Event("resize")); } });
  });
  await montar(page);
  const abrir = (h: number) => page.evaluate(async h => { await lab.pior(() => 0, () => (window as any).teclado(h), 6); return { fundo: innerHeight - document.querySelector("[data-mode]")!.getBoundingClientRect().bottom, falta: lab.falta(), coberta: lab.coberta() }; }, h);
  await page.getByRole("textbox").tap();
  const aberto = await abrir(320);
  expect(aberto.fundo).toBeGreaterThanOrEqual(320);
  expect(aberto.fundo).toBeLessThanOrEqual(334);
  expect(aberto.falta).toBeLessThanOrEqual(1);
  expect(aberto.coberta).toBeLessThanOrEqual(-11);
  const fechado = await abrir(0);
  expect(fechado.fundo).toBeLessThan(14);
  expect(fechado.falta).toBeLessThanOrEqual(1);
  await contexto.close();
});

test("o foco nunca para embaixo do cabeçalho nem da entrada", async ({ page, browserName }) => {
  await montar(page, { props: { error: true, entrada: { onModeChange: undefined } } });
  await page.evaluate(() => lab.set({ onEdit() {}, onRegenerate() {} }));
  await irPara(page, 150);
  const fora = () => page.evaluate(() => { const r = document.activeElement!.getBoundingClientRect(), [topo, fundo] = lab.barras(); return r.top < topo - 0.5 ? `${r.top} < ${topo}` : r.bottom > fundo + 0.5 ? `${r.bottom} > ${fundo}` : ""; });
  // Montadas fora da vista contam: é para elas que o Tab vai.
  for (const i of [147, 148, 149, 150, 151, 152, 153]) {
    if (!(await page.evaluate(i => { const b = lab.linha(i)?.querySelector("button"); b?.focus(); return !!b; }, i))) continue;
    await page.waitForTimeout(60);
    expect(await fora(), String(i)).toBe("");
  }
  // No WebKit do Playwright, Tab pula botões, como no Safari sem a opção ligada.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  for (const [tecla, vezes] of [[tab, 10], [`Shift+${tab}`, 20]] as const) for (let k = 0; k < vezes; k++) {
    await page.keyboard.press(tecla);
    await page.waitForTimeout(40);
    if (await page.evaluate(() => !!document.activeElement!.closest("[data-linha]"))) expect(await fora(), `${tecla} ${k}`).toBe("");
  }
});

test("trilho: sem a propriedade não existe; com ela, uma parada de Tab, setas, dica e ida até a mensagem", async ({ page }) => {
  await montar(page);
  await expect(trilho(page)).toHaveCount(0);
  await page.evaluate(() => lab.set({ moments: [lab.quando(20, 0, "A IA passou para Beatriz"), lab.quando(150, 1, "Reembolso aguarda aprovação"), lab.quando(290, 4, "3 não lidas")] }));
  const marcas = trilho(page).getByRole("button");
  await expect(marcas).toHaveCount(3);
  expect(await marcas.evaluateAll(b => b.map(e => (e as HTMLElement).tabIndex))).toEqual([-1, -1, 0]);
  // Na altura em que cada um está na conversa.
  const lugares = await marcas.evaluateAll(b => { const [topo, fundo] = lab.barras(); return b.map(e => { const r = e.getBoundingClientRect(); return (r.top + r.height / 2 - topo) / (fundo - topo); }); });
  [20 / 300, 150 / 300, 290 / 300].forEach((esperado, i) => expect(Math.abs(lugares[i]! - esperado)).toBeLessThan(0.04));
  await marcas.last().focus();
  await page.keyboard.press("ArrowUp");
  await expect(marcas.nth(1)).toBeFocused();
  await expect(marcas.nth(1)).toHaveAccessibleName(/Reembolso aguarda aprovação, .*\d\d:\d\d/);
  await expect(trilho(page).locator("[data-weight=thin]")).toContainText("Reembolso aguarda aprovação");
  await page.keyboard.press("Enter");
  await expect.poll(() => dentroDasBarras(page, 150)).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: "Reembolso aguarda aprovação: E se eu quiser" })).toHaveCount(1);
  await expect(marcas.nth(1)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trilho(page).locator("[data-weight=thin]")).toHaveCount(0);
  await page.keyboard.press("Home");
  await expect(marcas.first()).toBeFocused();
  await page.keyboard.press("End");
  await expect(marcas.last()).toBeFocused();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await marcas.first().hover();
  await expect(trilho(page).locator("[data-weight=thin]")).toContainText("A IA passou para Beatriz");
  expect(await trilho(page).locator("[data-weight=thin] b").evaluateAll(b => b.every(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight))).toBe(true);
  // A dica continua aberta quando o mouse vai até ela, e fica inteira dentro da peça.
  await trilho(page).locator("[data-weight=thin]").hover();
  expect(await trilho(page).locator("[data-weight=thin]").evaluate(e => { const r = e.getBoundingClientRect(), [topo, fundo] = lab.barras(); return r.top >= topo && r.bottom <= fundo && r.left >= 0; })).toBe(true);
  await marcas.first().click();
  await expect.poll(() => dentroDasBarras(page, 20)).toBe(true);
});

test("cabeçalho, entrada, erro e dica legíveis com o pior conteúdo passando por baixo", async ({ page }) => {
  for (const [tema, fundos] of [["light", ["#000", "var(--g-action)"]], ["dark", ["#fff", "var(--g-action)"]]] as const) for (const fundo of fundos) for (const nota of [false, true]) {
    await montar(page, { tema, props: { error: true, entrada: { mode: nota ? "note" : "reply" } } });
    await page.evaluate(() => lab.set((a: any) => ({ moments: [lab.quando(150, 1, "Reembolso aguarda aprovação")], entrada: { ...a.entrada, onModeChange() {} } })));
    await irPara(page, 150);
    await page.addStyleTag({ content: `*,*::before,*::after{transition:none!important;animation:none!important}[data-linha],[data-linha] *{background:${fundo}!important;color:transparent!important;border-color:transparent!important}[data-linha] :is(svg,button){visibility:hidden!important}` });
    await trilho(page).getByRole("button").hover();
    await page.waitForTimeout(200);
    for (const camada of [page.locator("header").locator(".."), page.locator("[data-mode]"), trilho(page).locator("[data-weight=thin]")]) {
      const medidas = await menorContraste(page, camada);
      expect(medidas.length).toBeGreaterThan(0);
      expect(medidas.filter(m => m.contraste < (m.texto === "ícone" ? 3 : 4.5)), `${tema} ${fundo} ${nota ? "nota" : "resposta"}`).toEqual([]);
      await page.evaluate(() => [...document.querySelectorAll("style")].at(-1)!.remove());
    }
  }
});

test("vidro só com conteúdo embaixo, e sólido para quem pede", async ({ page }) => {
  await montar(page);
  const ler = (qual: string) => page.evaluate(qual => { const s = getComputedStyle(document.querySelector(qual)!, "::before"); return { filtro: s.backdropFilter ?? (s as any).webkitBackdropFilter, opacidade: s.opacity, fundo: s.backgroundColor }; }, qual);
  const alto = "section > :has(> header)", entrada = "[data-mode]";
  expect((await ler(alto)).filtro).toContain("blur(12px)");
  await expect.poll(async () => (await ler(alto)).opacidade).toBe("1");
  expect((await ler(entrada)).filtro).toContain("blur(12px)");
  // Um vidro só: a moldura em volta da nossa entrada não aparece.
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("[data-mode]")!.parentElement!, "::before").display)).toBe("none");
  await page.evaluate(() => { const r = lab.rolo(); r.dispatchEvent(new WheelEvent("wheel", { deltaY: -1 })); r.scrollTop = 0; });
  await expect.poll(async () => (await ler(alto)).opacidade).toBe("0");
  await page.evaluate(() => { document.documentElement.dataset.material = "solid"; });
  for (const q of [alto, entrada]) expect((await ler(q)).filtro).toBe("none");
  await page.evaluate(() => { delete document.documentElement.dataset.material; lab.set({ chrome: "docked" }); });
  const r = await page.evaluate(() => { const [topo, fundo] = lab.barras(), l = lab.rolo().getBoundingClientRect(); return { vidros: [...document.querySelectorAll("section *")].filter(e => ["", "::before"].some(p => { const f = getComputedStyle(e, p || null).backdropFilter; return f && f !== "none"; })).filter(e => !e.matches("button")).length, separado: l.top >= topo && l.bottom <= fundo }; });
  expect(r).toEqual({ vidros: 0, separado: true });
});
