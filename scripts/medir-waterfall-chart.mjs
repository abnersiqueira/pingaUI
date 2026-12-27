// Mede montar o WaterfallChart e passar o ponteiro pelas partes, em velocidade normal e 6x mais lenta:
//   npm run build && node scripts/medir-waterfall-chart.mjs
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const mediana = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const js = (await build({
  stdin: { resolveDir: process.cwd(), loader: "tsx", contents: `
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { WaterfallChart } from "./dist/index.js";
const partes = n => Array.from({ length: n }, (_, i) => ({ id: "p" + i, label: "Parte " + (i + 1), total: !i || i === n - 1, value: i === n - 1 ? undefined : i ? (i % 3 ? 4 : -5) : 50 }));
window.abrir = n => flushSync(() => createRoot(document.getElementById("app")).render(<WaterfallChart label="t" steps={partes(n)} orientation="vertical" />));` },
  bundle: true, format: "iife", minify: true, write: false, jsx: "automatic", logLevel: "error", define: { "process.env.NODE_ENV": '"production"' },
})).outputFiles[0].text, css = readFileSync(resolve("dist/estilos.css"), "utf8");

const medir = async (browser, n, vezes) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.setContent(`<!doctype html><style>${css}</style><div id="app"></div>`);
  await page.addScriptTag({ content: js });
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: vezes });
  const r = await page.evaluate(async n => {
    const quadro = () => new Promise(requestAnimationFrame);
    let longa = 0;
    new PerformanceObserver(l => { for (const e of l.getEntries()) longa = Math.max(longa, e.duration); }).observe({ entryTypes: ["longtask"] });
    await quadro();
    const inicio = performance.now();
    window.abrir(n);
    const montou = performance.now() - inicio;
    await quadro(); await quadro();
    const pintou = performance.now() - inicio;
    await new Promise(r => setTimeout(r, 500));
    longa = 0;
    const partes = [...document.querySelectorAll("[data-parte]")], quadros = [], respostas = [];
    let antes = await quadro(), de = document.body;
    // Uma parte por quadro, indo e voltando: mais rápido do que uma mão consegue.
    for (let i = 0; i < 120; i++) {
      const para = partes[Math.abs(((i + n - 1) % (2 * n - 2)) - (n - 1))], t = performance.now();
      de.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: para }));
      para.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, relatedTarget: de }));
      while (!("ativa" in para.dataset)) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
      respostas.push(performance.now() - t);
      de = para;
      const agora = await quadro();
      quadros.push(agora - antes); antes = agora;
    }
    await new Promise(r => setTimeout(r, 100));
    const p95 = v => v.sort((a, b) => a - b)[Math.floor(v.length * 0.95)];
    return { "montar: React": montou, "montar: na tela": pintou, "ponteiro: FPS": 1000 * quadros.length / quadros.reduce((a, b) => a + b, 0), "ponteiro: quadro p95": p95(quadros), "ponteiro: resposta p95": p95(respostas), "ponteiro: pior tarefa longa": longa };
  }, n);
  await page.close();
  return r;
};

const browser = await chromium.launch(), tabela = {};
try {
  await medir(browser, 6, 1);
  for (const vezes of [1, 6]) for (const n of [6, 24]) {
    const m = [];
    for (let i = 0; i < 5; i++) m.push(await medir(browser, n, vezes));
    tabela[`${n} partes, ${vezes}x`] = Object.fromEntries(Object.keys(m[0]).map(k => [k, +mediana(m.map(v => v[k])).toFixed(1)]));
  }
} finally { await browser.close(); }
console.table(tabela);
