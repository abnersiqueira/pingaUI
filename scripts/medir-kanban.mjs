// Mede abrir e arrastar um Kanban de 1.000 cartões em duas versões construídas, no Chromium, em velocidade normal e 6x mais lenta:
//   node scripts/medir-kanban.mjs <dist A> <dist B> [1|6]      (B é a versão nova; rodar da raiz do repositório)
// O caso de 25 cartões mostra quanto do tempo é da máquina e do desenho, e não da quantidade.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const [A, B, so] = process.argv.slice(2);
if (!B) { console.error("uso: node scripts/medir-kanban.mjs <dist A> <dist B>"); process.exit(1); }
const mediana = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const app = (completo, n) => `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Kanban${completo ? ", KanbanCard" : ""} } from "pinga";
const columns = ["Novo", "Contato", "Proposta", "Negociação", "Fechado"].map(title => ({ id: title, title }));
const iniciais = Array.from({ length: ${n} }, (_, i) => ({ id: "n" + i, nome: "Negócio " + i, valor: i * 10, etapa: columns[i % 5].id }));
const getId = i => i.id, getColuna = i => i.etapa, getNome = i => i.nome;
const cartao = ${completo ? `i => <KanbanCard title={i.nome} value={"R$ " + i.valor} owner="Lívia Melo" tags={["Anual"]} status={{ label: "Parado há 9 dias", tone: "warning" }} />`
  : `i => <div><b>{i.nome}</b><div>R$ {i.valor}</div><div><span>LM</span> <span>Parado há 9 dias</span></div></div>`};
function App() {
  const [items, setItems] = useState(iniciais);
  const mover = ({ item, to }) => setItems(atuais => {
    const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
    coluna.splice(to.index, 0, { ...item, etapa: to.column });
    return [...outros.filter(i => i.etapa !== to.column), ...coluna];
  });
  return <Kanban label="t" columns={columns} items={items} getItemId={getId} getItemColumn={getColuna} getItemLabel={getNome} renderItem={cartao} onMove={mover} height={800}
    ${completo ? `appearance="panel" undoable collapsible columnSummary={(_, l) => { const s = l.reduce((t, i) => t + i.valor, 0); return { value: "R$ " + s, share: s / 4995000 }; }}` : ""} />;
}
window.abrir = () => createRoot(document.getElementById("app")).render(<App />);`;
const pacote = async (dist, completo, n = 1000) => ({
  css: readFileSync(resolve(dist, "estilos.css"), "utf8"),
  n, js: (await build({
    stdin: { contents: app(completo, n), resolveDir: process.cwd(), loader: "tsx" }, bundle: true, format: "iife", minify: true, write: false, jsx: "automatic", logLevel: "error",
    nodePaths: [resolve("node_modules")], alias: { pinga: resolve(dist, "index.js"), react: resolve("node_modules/react"), "react-dom": resolve("node_modules/react-dom") }, define: { "process.env.NODE_ENV": '"production"' },
  })).outputFiles[0].text,
});
const medir = async (browser, { css, js, n }, vezes) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.setContent(`<!doctype html><style>${css}</style><div id="app"></div>`);
  await page.addScriptTag({ content: js });
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: vezes });
  const r = await page.evaluate(async n => {
    const quadro = () => new Promise(requestAnimationFrame), espera = ms => new Promise(r => setTimeout(r, ms));
    let longas = [];
    new PerformanceObserver(l => longas.push(...l.getEntries().map(e => e.duration))).observe({ entryTypes: ["longtask"] });
    const colher = async () => { await espera(150); const v = longas; longas = []; return { pior: Math.max(0, ...v), soma: v.reduce((a, b) => a + b, 0) }; };
    const inicio = performance.now();
    window.abrir();
    while (!document.querySelector("[data-cartao]")) await quadro();
    await quadro();
    const pintou = performance.now() - inicio;
    while (document.querySelectorAll("[data-cartao]").length < n) await quadro();
    const completo = performance.now() - inicio;
    await espera(500);
    const abertura = await colher();

    const cartao = document.querySelector("[data-cartao]"), r = cartao.getBoundingClientRect(), x0 = r.left + 30, y0 = r.top + 20;
    const mandar = (tipo, alvo, x, y) => alvo.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "mouse", button: tipo === "pointermove" ? -1 : 0, buttons: 1, clientX: x, clientY: y }));
    mandar("pointerdown", cartao, x0, y0);
    const deltas = [], comeco = performance.now();
    let antes = await quadro(), trocas = 0, lugar = "";
    while (performance.now() - comeco < 3000) {
      // Vai e volta pelas cinco colunas, subindo e descendo.
      const t = (performance.now() - comeco) / 3000;
      mandar("pointermove", window, 120 + 1150 * (0.5 - 0.5 * Math.cos(t * 4 * Math.PI)), 420 + 260 * Math.sin(t * 14 * Math.PI));
      const agora = await quadro();
      deltas.push(agora - antes); antes = agora;
      const vaga = document.querySelector("[data-vaga]"), novo = vaga ? vaga.closest("section").dataset.coluna + [...vaga.parentElement.children].indexOf(vaga) : "";
      if (novo !== lugar) { lugar = novo; trocas++; }
    }
    const arraste = await colher();
    mandar("pointerup", window, 700, 400);
    await espera(600);
    const solta = await colher();
    deltas.sort((a, b) => a - b);
    return { "abrir: 1ª pintura": pintou, "abrir: todos prontos": completo, "abrir: pior tarefa": abertura.pior, "abrir: soma das longas": abertura.soma,
      "arrastar: FPS": 1000 * deltas.length / deltas.reduce((a, b) => a + b, 0), "arrastar: quadro p95": deltas[Math.floor(deltas.length * 0.95)], "arrastar: pior tarefa": arraste.pior, "arrastar: trocas de lugar": trocas, "soltar: pior tarefa": solta.pior };
  }, n);
  await page.close();
  return r;
};

const casos = { "A": await pacote(A, false), "B": await pacote(B, false), "B completo": await pacote(B, true), "B completo, 25 cartões": await pacote(B, true, 25) }, browser = await chromium.launch();
try {
  for (const vezes of so ? [Number(so)] : [1, 6]) {
    const medidas = Object.fromEntries(Object.keys(casos).map(c => [c, []]));
    for (let i = 0; i < 3; i++) for (const c of Object.keys(casos)) medidas[c].push(await medir(browser, casos[c], vezes));
    console.log(`\n${vezes}x mais lento, mediana de 3 (ms, menos FPS e trocas)`);
    console.table(Object.fromEntries(Object.keys(medidas.A[0]).map(m => [m, Object.fromEntries(Object.keys(casos).map(c => [c, +mediana(medidas[c].map(v => v[m])).toFixed(1)]))])));
  }
} finally { await browser.close(); }
