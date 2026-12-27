// Mede montar um CohortChart de 36 por 36 (666 células) e de 12 por 12 (78) e passar o ponteiro por ele, no Chromium, em velocidade normal e 6x mais lenta:
//   node scripts/medir-cohort-chart.mjs      (depois de npm run build, da raiz do repositório)
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const app = `
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { CohortChart } from "pinga";
const criar = n => Array.from({ length: n }, (_, i) => ({ label: "turma " + i, size: 200 + i * 9, partial: true, values: Array.from({ length: n - i }, (_, j) => Math.round((200 + i * 9) * (0.3 + i * 0.006 + 0.6 * Math.exp(-j / 7)))) }));
window.abrir = (view, n) => flushSync(() => createRoot(document.getElementById("app")).render(<CohortChart label="t" cohorts={criar(n)} defaultView={view} height={400} style={{ "--g-cohort-max-height": "none", "--g-cohort-cell-min": "24px", "--g-cohort-cell-height": "16px", "--g-cohort-row-gap": "2px" }} />));`;
const js = (await build({
  stdin: { contents: app, resolveDir: process.cwd(), loader: "tsx" }, bundle: true, format: "iife", minify: true, write: false, jsx: "automatic", logLevel: "error",
  nodePaths: [resolve("node_modules")], alias: { pinga: resolve("dist/index.js"), react: resolve("node_modules/react"), "react-dom": resolve("node_modules/react-dom") }, define: { "process.env.NODE_ENV": '"production"' },
})).outputFiles[0].text, css = readFileSync("dist/estilos.css", "utf8");
const ordem = v => [...v].sort((a, b) => a - b), mediana = v => ordem(v)[Math.floor(v.length / 2)], arredondar = v => Math.round(v * 10) / 10;

const medir = async (browser, view, n, vezes) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.setContent(`<!doctype html><style>${css}</style><body style="margin:0"><div id="app"></div>`);
  await page.addScriptTag({ content: js });
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: vezes });
  const r = await page.evaluate(async ([view, n]) => {
    const quadro = () => new Promise(requestAnimationFrame), inicio = performance.now();
    window.abrir(view, n);
    document.body.offsetHeight;
    const montar = performance.now() - inicio;
    await quadro(); await new Promise(r => setTimeout(r));
    const pintar = performance.now() - inicio;
    await new Promise(r => setTimeout(r, 300));
    // Cada passo cai em outra célula: evento, React, estilo e layout, e depois o intervalo entre quadros.
    const caixa = document.querySelector(view === "grid" ? "tbody" : "svg[height='400']").getBoundingClientRect(), passos = [], quadros = [];
    let antes = await quadro();
    for (let k = 0; k < 60; k++) {
      const x = caixa.left + (view === "grid" ? 130 : 40) + (k * 37) % 500, y = caixa.top + 10 + (k * 53) % (caixa.height - 20), t = performance.now();
      const alvo = document.elementFromPoint(x, y);
      alvo.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: x, clientY: y, pointerType: "mouse" }));
      await null; document.body.offsetHeight;
      passos.push(performance.now() - t);
      const agora = await quadro(); quadros.push(agora - antes); antes = agora;
    }
    return { montar, pintar, passos, quadros, marcadas: document.querySelectorAll("[data-ativo]").length };
  }, [view, n]);
  await page.close();
  return { montar: r.montar, pintar: r.pintar, passo: mediana(r.passos), passoP95: ordem(r.passos)[57], quadro: mediana(r.quadros), quadroP95: ordem(r.quadros)[57], marcadas: r.marcadas };
};
const browser = await chromium.launch();
for (const [view, n] of [["grid", 36], ["curves", 36], ["grid", 12]]) for (const vezes of [1, 6]) {
  const rodadas = [];
  for (let i = 0; i < 3; i++) rodadas.push(await medir(browser, view, n, vezes));
  console.log(view, n, `${vezes}x`, Object.fromEntries(Object.keys(rodadas[0]).map(k => [k, arredondar(mediana(rodadas.map(r => r[k])))])));
}
await browser.close();
