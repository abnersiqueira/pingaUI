// Página só de teste: a spec a compila com esbuild, a partir do pacote montado.
import { createRef } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { TaskActivity, SelectionBar, StickyBar, Toaster, toast, type TaskActivityProps, type TaskActivityItem } from "../../dist/index.js";

// Cada uma na sua raiz: como o documento pede, a página não é desenhada de novo a cada porcentagem.
const raiz = createRoot(document.querySelector("#palco")!), daPeca = createRoot(document.body.appendChild(document.createElement("div"))), pedidos: string[] = [];
let extra: Partial<TaskActivityProps> = {}, tarefas: TaskActivityItem[] = [], volta = { selecao: 0, rodape: false };
const caixa = createRef<HTMLDivElement>(), pedir = (qual: string) => (id: string) => { pedidos.push(`${qual} ${id}`); };
const desenhar = () => flushSync(() => daPeca.render(<TaskActivity tasks={tarefas} onCancel={pedir("cancelar")} onRetry={pedir("repetir")} onDismiss={pedir("sair")} {...extra} />));
const desenharPagina = () => flushSync(() => raiz.render(
  <div ref={caixa}>
    <input aria-label="Busca" />
    {Array.from({ length: 80 }, (_, i) => <p key={i} style={{ margin: 0, padding: "6px 16px", borderBottom: "1px solid var(--g-border)", color: "var(--g-text)", font: "400 13px/20px var(--g-font)" }}>Linha {i + 1} · Padaria Aurora · Recife · R$ 1.250,00 · em aberto</p>)}
    {volta.selecao ? <SelectionBar position="fixed" count={volta.selecao} noun={["cliente", "clientes"]} actions={[{ id: "a", label: "Arquivar", onAction: () => {} }]} onClear={() => {}} /> : null}
    {volta.rodape ? <StickyBar as="footer" side="bottom" title="Rodapé" /> : null}
    <Toaster />
  </div>,
));
const quadro = () => new Promise<number>(requestAnimationFrame);

const banca = {
  pedidos,
  mostrar(novas: TaskActivityItem[], props?: Partial<TaskActivityProps>) { tarefas = novas; if (props) extra = props; desenhar(); },
  em(novo: Partial<typeof volta>) { volta = { ...volta, ...novo }; desenharPagina(); },
  avisar(title: string) { toast({ title, durationMs: 0 }); },
  /** `n` tarefas, `porSegundo` atualizações, uma andando por vez ou todas; conta quadros e linhas que mudaram na página. */
  async medir({ n = 20, porSegundo = 30, segundos = 4, todas = true, aberta = true }) {
    // Tarefas novas a cada medida: as da anterior já chegaram ao fim, e a porcentagem não volta.
    const vez = performance.now();
    const ver = (k: number): TaskActivityItem[] => Array.from({ length: n }, (_, i) => ({ id: `${vez} ${i}`, title: `Tarefa ${i}`, detail: "Importando a planilha", status: "running", progress: todas ? (k * 0.4 + i * 2) % 101 : i === 0 ? k * 0.4 : 10 }));
    tarefas = []; desenhar();
    tarefas = ver(0); extra = { open: aberta }; desenhar();
    await new Promise(r => setTimeout(r, 600));
    const linhas = new Set<Element>(), porPasso: number[] = [], react: number[] = [];
    const olho = new MutationObserver(l => l.forEach(m => { const li = (m.target instanceof Element ? m.target : m.target.parentElement)?.closest("li"); if (li) linhas.add(li); }));
    olho.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    const inicio = await quadro(), intervalos: number[] = [];
    let antes = inicio, k = 0;
    while (antes - inicio < segundos * 1000) {
      const agora = await quadro();
      intervalos.push(agora - antes);
      antes = agora;
      const alvo = Math.floor((agora - inicio) / 1000 * porSegundo);
      if (alvo <= k) continue;
      k = alvo;
      const t0 = performance.now();
      tarefas = ver(k); desenhar();
      react.push(performance.now() - t0);
      porPasso.push(new Set([...olho.takeRecords().map(m => (m.target instanceof Element ? m.target : m.target.parentElement)?.closest("li")).filter(Boolean)]).size);
    }
    olho.disconnect();
    const ordem = (v: number[]) => [...v].sort((a, b) => a - b), media = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const i = ordem(intervalos), r = ordem(react);
    return { quadros: Math.round(1000 / media(intervalos)), p95: +i[Math.floor(i.length * .95)]!.toFixed(1), passos: porPasso.length, linhasPorPasso: +media(porPasso).toFixed(2), desenhoMedio: +media(react).toFixed(2), desenhoP95: +r[Math.floor(r.length * .95)]!.toFixed(2) };
  },
};
desenharPagina();
Object.assign(window, { banca });
