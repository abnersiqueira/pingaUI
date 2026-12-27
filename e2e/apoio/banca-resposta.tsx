// Página só de teste: a spec a compila com esbuild, a partir do pacote montado.
import { useState } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { StreamingResponse, type StreamingResponseProps } from "../../dist/index.js";
import { analisar } from "../../src/ia/markdown/analisar";
import { criarTexto, maus, pedacos } from "../../tests/apoio-markdown";

interface Salto { value: number; sources: { node?: Node; previousRect: DOMRect; currentRect: DOMRect }[] }
let raiz: Root | undefined, no: HTMLElement;
const nova = () => { raiz?.unmount(); no = document.createElement("div"); document.querySelector("#palco")!.replaceChildren(no); raiz = createRoot(no); };
const quadro = () => new Promise<number>(requestAnimationFrame);
const dorme = (ms: number) => new Promise(r => setTimeout(r, ms));
const mediana = (v: number[]) => [...v].sort((a, b) => a - b);
const desenhar = (content: string, p: Partial<StreamingResponseProps> = {}) => flushSync(() => raiz!.render(<StreamingResponse content={content} status="running" {...p} />));
const { resposta, tabela, codigo, lista } = criarTexto();

/** Escreve o texto a cerca de 100 pedaços por segundo e anota tudo o que a pessoa veria pular. */
async function assistir(texto: string, largura: number, p: Partial<StreamingResponseProps> = {}, base = "") {
  nova();
  // Como em uma conversa: a área rola, e a tela segue o fim.
  const palco = document.querySelector<HTMLElement>("#palco")!;
  Object.assign(palco.style, { height: "600px", overflow: "auto" });
  no.style.width = `${largura}px`;
  const saltos: string[] = [];
  let recuo = 0, mexeu = 0, cruas = 0, amostra = "", altura = 0;
  const olho = PerformanceObserver.supportedEntryTypes.includes("layout-shift") ? new PerformanceObserver(l => { for (const e of l.getEntries() as unknown as Salto[]) saltos.push(`${e.value.toFixed(5)} ${e.sources.map(s => `${s.node?.nodeName} "${s.node?.textContent?.slice(0, 40)}" ${s.previousRect.x},${s.previousRect.y} > ${s.currentRect.x},${s.currentRect.y}`).join("; ")}`); }) : undefined;
  olho?.observe({ type: "layout-shift" });
  const partes = pedacos(texto), prontos = new Map<Element, number>();
  let t = base, k = 0;
  if (base) { desenhar(t, p); await dorme(300); }
  const inicio = await quadro();
  while (k < partes.length) {
    const agora = await quadro(), ate = Math.max(k + 1, Math.floor((agora - inicio) / 10));
    t += partes.slice(k, ate).join("");
    k = ate;
    desenhar(t, p);
    const conteudo = no.querySelector("[data-chegando]")!, filhos = [...conteudo.querySelectorAll(":scope > * > *")], topo = conteudo.getBoundingClientRect().top, h = conteudo.getBoundingClientRect().height;
    recuo = Math.max(recuo, altura - h);
    altura = Math.max(altura, h);
    // Todo bloco, linha de tabela e item já pronto fica onde está.
    for (const el of [...filhos.slice(0, -1), ...no.querySelectorAll("tr, li")]) {
      const y = el.getBoundingClientRect().top - topo, antes = prontos.get(el);
      if (antes !== undefined) mexeu = Math.max(mexeu, Math.abs(y - antes));
      prontos.set(el, y);
    }
    palco.scrollTop = palco.scrollHeight;
    const copia = (base ? filhos.at(-1)! : conteudo).cloneNode(true) as HTMLElement;
    copia.querySelectorAll("pre").forEach(x => x.remove());
    if (/\*\*|~~|`|\]\(/.test(copia.textContent!)) { cruas++; amostra ||= copia.textContent!.slice(-60); }
  }
  const antesDoFim = no.querySelector("[data-chegando]")!.getBoundingClientRect().height;
  desenhar(t, { ...p, status: "success" });
  await quadro(); await quadro(); await dorme(50);
  recuo = Math.max(recuo, antesDoFim - no.firstElementChild!.firstElementChild!.getBoundingClientRect().height);
  olho?.disconnect();
  palco.removeAttribute("style");
  return { leve: Boolean(no.querySelector("[data-leve]")), saltos, recuo, mexeu, cruas, amostra, lado: document.documentElement.scrollWidth - innerWidth };
}

/** Um desenho por pedaço, sem descanso, com `base` já na tela: JS e leiaute, em ms. */
async function porPedaco(base: string, resto: string, n = 120) {
  nova();
  desenhar(base);
  await dorme(200);
  const v: number[] = [], partes = pedacos(resto);
  let t = base;
  for (let i = 0; i < n; i++) { t += partes[i]; const a = performance.now(); desenhar(t); void no.offsetHeight; v.push(performance.now() - a); if (i % 10 === 9) await quadro(); }
  const s = mediana(v);
  return { mediana: +s[s.length >> 1]!.toFixed(1), p95: +s[Math.floor(s.length * 0.95)]!.toFixed(1), nos: no.querySelectorAll("*").length };
}
/** Quanto do tempo de um pedaço é só ler o texto. */
function ler(base: string, resto: string) { let d = analisar(base, "chegando"); const v = pedacos(resto).slice(0, 200).map((p, i, t) => { const x = base + t.slice(0, i + 1).join(""), a = performance.now(); d = analisar(x, "chegando", d); return performance.now() - a; }); return { inteiro: (() => { const a = performance.now(); analisar(base); return +(performance.now() - a).toFixed(1); })(), mediana: +mediana(v)[100]!.toFixed(2) }; }
async function montar(texto: string) {
  const v: number[] = [];
  for (let i = 0; i < 5; i++) { nova(); await quadro(); const a = performance.now(); desenhar(texto, { status: "success" }); void no.offsetHeight; v.push(performance.now() - a); }
  return +mediana(v)[2]!.toFixed(0);
}
/** O caso de verdade: setState comum a cada 10 ms, com alguém digitando ao lado. */
async function digitando(palavras: number, ms: number) {
  nova();
  let por: (t: string) => void = () => {};
  function Tela() { const [t, setT] = useState(() => resposta(palavras)), [v, setV] = useState(""); por = setT; return <><input value={v} onChange={e => setV(e.target.value)} /><StreamingResponse content={t} status="running" /></>; }
  flushSync(() => raiz!.render(<Tela />));
  no.querySelector("input")!.focus();
  await dorme(300);
  const teclas: number[] = [], olho = new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === "keydown") teclas.push(e.duration); });
  olho.observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
  let t = resposta(palavras), quadros = 0, vivo = true, mudou = 0, ultimo = "";
  const partes = pedacos(`\n\n${resposta(1500)}`), inicio = performance.now();
  let k = 0;
  const relogio = setInterval(() => { const ate = Math.floor((performance.now() - inicio) / 10); if (ate > k) { t += partes.slice(k, ate).join(""); k = ate; por(t); } }, 10);
  const conteudo = no.querySelector("[data-chegando]")!;
  const conta = async () => { while (vivo) { await quadro(); quadros++; const x = conteudo.lastElementChild!.textContent!; if (x !== ultimo) { mudou++; ultimo = x; } } };
  void conta();
  await dorme(ms);
  vivo = false; clearInterval(relogio); olho.disconnect();
  const s = (performance.now() - inicio) / 1000, visto = no.querySelector("[data-chegando]")!.textContent!, atraso = t.length - 20 - t.lastIndexOf(visto.slice(-12));
  return { fps: +(quadros / s).toFixed(0), textoPorSegundo: +(mudou / s).toFixed(0), atraso, teclas: teclas.length, teclaP95: mediana(teclas)[Math.floor(teclas.length * 0.95)] };
}
function hostis() {
  nova();
  flushSync(() => raiz!.render(<>{maus.map(([nome, t]) => <section key={nome} aria-label={nome}><StreamingResponse content={t} /><StreamingResponse content={t} status="running" /></section>)}</>));
}
const hidratar = (props: StreamingResponseProps) => { const erros: string[] = []; hydrateRoot(document.querySelector("#servidor")!, <StreamingResponse {...props} />, { onRecoverableError: e => { erros.push(String(e)); } }); return dorme(300).then(() => erros); };
const mostrar = (content: string, p: Partial<StreamingResponseProps> = {}) => { nova(); desenhar(content, p); };

Object.assign(window, { banca: { assistir, ler, porPedaco, montar, digitando, hostis, hidratar, mostrar, resposta, tabela, codigo, lista } });
