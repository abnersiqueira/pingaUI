// Compara a Conversation com as barras de vidro, com as barras presas e o ChatThread, em uma conversa de 5.000 mensagens, no Chromium:
//   node scripts/medir-conversa.mjs [lentidão da CPU, padrão 1] [repetições, padrão 5] [só uma: floating, solid (as mesmas barras sem desfoque), docked ou ChatThread]      (depois do build, da raiz do repositório)
//   SEM_LIMITE=1: sem o teto de 60 quadros por segundo, para ver quanto o desfoque custa. DIST=pasta: mede outra montagem.
// Só informa: o tempo oscila com a máquina. O que não pode piorar está em e2e/pinga10-conversation.spec.ts, por contagem.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const lentidao = Number(process.argv[2] ?? 1), vezes = Number(process.argv[3] ?? 5), dist = process.env.DIST ?? "dist";
const app = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { ChatThread, Conversation, MessageInput } from "pinga";
const P = "pedido entrega amanhã cliente boleto endereço confirmar atendimento sistema produto troca prazo valor nota fiscal cadastro".split(" ");
let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
const frase = n => Array.from({ length: n }, () => P[Math.floor(r() * P.length)]).join(" ") + ".";
const base = Array.from({ length: 5000 }, (_, i) => ({ i, hora: 1766500000000 + i * 40000, texto: Array.from({ length: r() < .55 ? 1 : 3 }, () => frase(3 + Math.floor(r() * r() * 70))).join("\\n\\n") }));
const conversa = chrome => ({ peca: Conversation, dados: base.map(b => ({ id: "m" + b.i, role: b.i % 2 ? "assistant" : "user", content: b.texto, createdAt: b.hora })), juntar: (m, t) => ({ ...m, content: m.content + t, status: "running" }), props: { conversationId: "c", chrome, title: "Teste", composer: <MessageInput onSend={() => {}} onUpload={async () => 1} /> } });
const formas = {
  floating: conversa("floating"), solid: conversa("floating"), docked: conversa("docked"),
  ChatThread: { peca: ChatThread, dados: base.map(b => ({ id: "m" + b.i, authorId: b.i % 2 ? "ana" : "eu", text: b.texto, createdAt: b.hora })), juntar: (m, t) => ({ ...m, text: m.text + t }), props: { currentUserId: "eu", composer: false, participants: [{ id: "eu", name: "Você" }, { id: "ana", name: "Ana" }] } },
};
window.abrir = nome => {
  if (nome === "solid") document.documentElement.dataset.material = "solid";
  const f = formas[nome];
  const App = () => { const [mensagens, setMensagens] = useState(f.dados); window.token = t => setMensagens(a => [...a.slice(0, -1), f.juntar(a.at(-1), t)]); return <div style={{ height: 700, display: "grid", gridTemplateRows: "minmax(0,1fr) auto" }}><f.peca {...f.props} messages={mensagens} />{f.props.composer ? null : <input id="tecla" />}</div>; };
  const t = performance.now();
  flushSync(() => createRoot(document.getElementById("app")).render(<App />));
  return new Promise(ok => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => ok(performance.now() - t); c.port2.postMessage(0); }));
};
window.rolo = () => [...document.querySelectorAll("#app *")].find(e => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY));
window.fps = async (ms, passo) => { const e = rolo(); e.scrollTop = e.scrollHeight; let n = 0, pior = 0, antes = await new Promise(requestAnimationFrame); const ini = antes; while (antes - ini < ms) { e.scrollTop -= passo(e); const t = await new Promise(requestAnimationFrame); pior = Math.max(pior, t - antes); antes = t; n++; } return { fps: Math.round(n / (antes - ini) * 1000), pior: Math.round(pior) }; };`;
const js = (await build({
  stdin: { contents: app, resolveDir: process.cwd(), loader: "tsx" }, bundle: true, format: "iife", minify: true, write: false, jsx: "automatic", logLevel: "error",
  alias: { pinga: resolve(dist, "index.js") }, define: { "process.env.NODE_ENV": '"production"' },
})).outputFiles[0].text;
const css = readFileSync(resolve(dist, "estilos.css"), "utf8"), ordenar = v => [...v].sort((a, b) => a - b), mediana = v => ordenar(v)[v.length >> 1];

const browser = await chromium.launch({ args: process.env.SEM_LIMITE ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : [] });
const nova = async () => {
  const page = await browser.newPage({ viewport: { width: 760, height: 760 } }), cdp = await page.context().newCDPSession(page);
  await page.setContent(`<!doctype html><style>${css} body{margin:0}</style><div id="app"></div>`);
  await page.addScriptTag({ content: js });
  await cdp.send("Performance.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: lentidao });
  return { page, cdp };
};
console.log(`CPU ${lentidao}x mais lenta, ${vezes} repetições, 5.000 mensagens`);
for (const nome of process.argv[4] ? [process.argv[4]] : ["floating", "docked", "ChatThread"]) {
  const abrir = [], fluxo = [], leitura = [], tudo = [], teclas = [], tokens = [];
  let memoria, nos;
  for (let i = 0; i < vezes; i++) {
    const { page, cdp } = await nova();
    const ler = async () => { await cdp.send("HeapProfiler.collectGarbage"); return Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m => [m.name, m.value])); };
    const antes = await ler();
    abrir.push(await page.evaluate(n => abrir(n), nome));
    await page.waitForTimeout(500);
    const depois = await ler();
    memoria = (depois.JSHeapUsedSize - antes.JSHeapUsedSize) / 1048576;
    nos = depois.Nodes - antes.Nodes;
    leitura.push(await page.evaluate(() => fps(2000, () => 40)));
    tudo.push(await page.evaluate(() => fps(2000, e => e.scrollHeight / 120)));
    // 100 tokens por segundo no fim, enquanto se digita.
    await page.evaluate(() => { rolo().scrollTop = 1e9; });
    await page.waitForTimeout(300);
    await page.focus("#tecla, textarea");
    await page.evaluate(() => {
      window.lat = []; window.tarefas = [];
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === "keydown") lat.push(e.duration); }).observe({ type: "event", durationThreshold: 16 });
      const ini = performance.now(); let n = 0; window.q = 0; (function conta() { window.q++; window.passou = performance.now() - ini; requestAnimationFrame(conta); })();
      window.fluxo = setInterval(() => { while (n < (performance.now() - ini) / 10) { n++; const t = performance.now(); token("palavra "); window.n = n; tarefas.push(t); } }, 10);
    });
    const ini = await cdp.send("Performance.getMetrics");
    for (let k = 0; k < 8; k++) { await page.keyboard.press("a"); await page.waitForTimeout(150); }
    const fim = await cdp.send("Performance.getMetrics"), valor = (m, c) => m.metrics.find(x => x.name === c).value;
    tokens.push((valor(fim, "TaskDuration") - valor(ini, "TaskDuration")) * 1000 / await page.evaluate(() => { clearInterval(fluxo); return window.n; }));
    fluxo.push(await page.evaluate(() => Math.round(q / passou * 1000)));
    teclas.push(...await page.evaluate(() => lat.length ? lat : [16]));
    await page.close();
  }
  console.log(JSON.stringify({
    peca: nome, "abrir (ms)": Math.round(mediana(abrir)), "FPS lendo": mediana(leitura.map(l => l.fps)), "pior quadro lendo (ms)": mediana(leitura.map(l => l.pior)), "FPS lista toda em 2 s": mediana(tudo.map(l => l.fps)),
    "FPS no streaming": mediana(fluxo), "pior tecla no streaming (ms)": ordenar(teclas).at(-1), "CPU por token (ms)": +mediana(tokens).toFixed(1), "memória JS (MB)": +memoria.toFixed(1), "nós": nos,
  }));
}
await browser.close();
