// Compara a velocidade de ordenar entre duas versões construídas, no Chromium:
//   node scripts/medir-tabela.mjs <dist A> <dist B>      (B é a versão nova; rodar da raiz do repositório)
// Falha se B passa dos limites do desenho: +20% ao ordenar 10.000 linhas, 32 ms no pior quadro com 15.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const [A, B] = process.argv.slice(2);
if (!B) { console.error("uso: node scripts/medir-tabela.mjs <dist A> <dist B>"); process.exit(1); }
const mediana = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const app = `
import { createRoot } from "react-dom/client";
import { DataTable } from "pinga";
const N = window.N, id = r => r.id;
const rows = Array.from({ length: N }, (_, i) => ({ id: "r" + i, i, nome: "Pessoa " + ((i * 7919) % N), bloco: Math.floor(i / 10) * 10 + (i * 7) % 10, data: "2026-01-" + (i % 28 + 1), valor: i * 1.5 }));
const columns = ["i", "nome", "bloco", "data", "valor"].map(key => ({ key, header: key }));
createRoot(document.getElementById("app")).render(<DataTable label="t" columns={columns} rows={rows} getRowId={id} height={window.H} selectable />);`;
const pacote = async dist => ({
  css: readFileSync(resolve(dist, "estilos.css"), "utf8"),
  js: (await build({
    stdin: { contents: app, resolveDir: process.cwd(), loader: "tsx" }, bundle: true, format: "iife", minify: true, write: false, jsx: "automatic", logLevel: "error",
    nodePaths: [resolve("node_modules")], alias: { pinga: resolve(dist, "index.js"), react: resolve("node_modules/react"), "react-dom": resolve("node_modules/react-dom") }, define: { "process.env.NODE_ENV": '"production"' },
  })).outputFiles[0].text,
});
const abrir = async (browser, { css, js }, N, H) => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.setContent(`<!doctype html><style>${css}</style><div id="app"></div>`);
  await page.addScriptTag({ content: `window.N=${N};window.H=${H};${js}` });
  await page.waitForSelector("[data-index]");
  return page;
};
// Do clique até o DOM trocado e o layout pronto. "nome" embaralha tudo (troca seca); "bloco" troca dentro de grupos de 10 (desliza).
const ordenar = (page, coluna) => page.evaluate(async coluna => {
  const botao = t => [...document.querySelectorAll("[role=columnheader] button")].find(b => b.textContent.trim() === t), tempos = [];
  for (let i = 0; i < 60; i++) {
    const alvo = botao(i % 2 ? coluna : "i"), t = performance.now();
    alvo.click();
    await new Promise(r => queueMicrotask(() => queueMicrotask(r)));
    document.querySelector("[role=rowgroup]").getBoundingClientRect();
    if (i > 9 && i % 2) tempos.push(performance.now() - t);
    if (alvo.closest("[role=columnheader]").getAttribute("aria-sort") === "none") throw Error("a ordenação não entrou na mesma tarefa");
    document.getAnimations().forEach(a => a.finish());
    await new Promise(r => setTimeout(r, 20)); // cada troca parte de tudo parado
  }
  return tempos.sort((a, b) => a - b)[tempos.length >> 1];
}, coluna);
const piorQuadro = page => page.evaluate(async () => {
  const quadro = () => new Promise(requestAnimationFrame), botao = document.querySelector("[role=columnheader] button");
  botao.click();
  await new Promise(r => setTimeout(r, 700)); // aquece; em seguida inverte, e as 15 trocam de lugar
  await quadro();
  let antes = await quadro(), pior = 0;
  botao.click();
  for (const fim = performance.now() + 420; performance.now() < fim;) { const t = await quadro(); pior = Math.max(pior, t - antes); antes = t; }
  return pior;
});

const pastas = [await pacote(A), await pacote(B)], casos = { "10.000, troca seca": [[], []], "10.000, deslizando": [[], []], "pior quadro, 15 linhas": [[], []] };
const [seca, deslizando, quadros] = Object.values(casos), browser = await chromium.launch();
try {
  for (let i = 0; i < 5; i++) for (const p of i % 2 ? [1, 0] : [0, 1]) {
    for (const [coluna, medidas] of [["nome", seca], ["bloco", deslizando]]) { const page = await abrir(browser, pastas[p], 10_000, 480); medidas[p].push(await ordenar(page, coluna)); await page.close(); }
    const page = await abrir(browser, pastas[p], 15, 720);
    quadros[p].push(await piorQuadro(page));
    await page.close();
  }
} finally { await browser.close(); }

console.table(Object.entries(casos).map(([caso, [a, b]]) => ({ caso, "A (ms)": +mediana(a).toFixed(1), "B (ms)": +mediana(b).toFixed(1) })));
// Abaixo de 2 ms é ruído: a mesma pasta contra ela mesma já varia 24% no caso rápido.
const lento = ([a, b]) => mediana(b) > mediana(a) * 1.2 && mediana(b) - mediana(a) > 2;
const falhou = lento(seca) || lento(deslizando) || mediana(quadros[1]) > 32;
console.log(falhou ? "FORA DO LIMITE" : "dentro do limite");
process.exit(falhou ? 1 : 0);
