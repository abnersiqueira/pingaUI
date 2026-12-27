import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SankeyChart, type SankeyChartProps, type SankeyLink, type SankeyNode } from "../src";
import { dispor, montar, trajeto, type Grafo } from "../src/componentes/sankey-chart/disposicao";
import { provarContrato } from "./apoio-contrato";

const nodes: SankeyNode[] = [
  { id: "whats", label: "WhatsApp" }, { id: "site", label: "Site" },
  { id: "ia", label: "IA" }, { id: "gente", label: "Pessoas" },
  { id: "ok", label: "Resolvidas" }, { id: "aberto", label: "Em aberto" },
];
const links: SankeyLink[] = [
  { source: "whats", target: "ia", value: 60 }, { source: "whats", target: "gente", value: 40 },
  { source: "site", target: "ia", value: 20 },
  { source: "ia", target: "ok", value: 72 }, { source: "ia", target: "aberto", value: 8 },
  { source: "gente", target: "ok", value: 30 }, { source: "gente", target: "aberto", value: 10 },
];
const l = (texto: string): SankeyLink[] => texto.split(" ").map(t => { const [source, target, value] = t.split(/[>:]/); return { source: source!, target: target!, value: Number(value ?? 1) }; });
const n = (texto: string): SankeyNode[] => texto.split(" ").map(id => ({ id }));
const camadas = (g: Grafo) => Object.fromEntries(g.nos.map(no => [no.id, no.camada]));
const tela = { ao: 700, atraves: 300, no: 8, espaco: 24, rotulos: () => [0, 0] as [number, number] };

/** 40 nós em 5 camadas e 120 ligações, algumas pulando camada. */
export function grande() {
  let s = 7;
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const nodes = Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, label: `Etapa ${i + 1}` })), pares = new Map<string, SankeyLink>();
  while (pares.size < 120) {
    const c = Math.floor(sorte() * 4), salto = c < 3 && sorte() < 0.1 ? 2 : 1;
    const source = `n${c * 8 + Math.floor(sorte() * 8)}`, target = `n${(c + salto) * 8 + Math.floor(sorte() * 8)}`;
    pares.set(source + target, { source, target, value: 5 + Math.floor(sorte() * 200) });
  }
  return { nodes, links: [...pares.values()] };
}

describe("montar", () => {
  it("camadas pelo caminho mais longo, com quem não tem saída no fim", () => {
    expect(camadas(montar(nodes, links))).toEqual({ whats: 0, site: 0, ia: 1, gente: 1, ok: 2, aberto: 2 });
    expect(camadas(montar(n("a b c d"), l("a>b b>c a>c a>d")))).toEqual({ a: 0, b: 1, c: 2, d: 2 });
  });
  it("camada informada vale, e camada vazia não abre buraco", () => {
    expect(camadas(montar([{ id: "a" }, { id: "b", layer: 1 }, { id: "c", layer: 6 }, { id: "d", layer: 1 }], l("a>b b>c a>d")))).toEqual({ a: 0, b: 1, d: 1, c: 2 });
  });
  it("ciclo não trava: a volta sai do desenho e é avisada", () => {
    const g = montar(n("a b c"), l("a>b:5 b>c:3 c>a:2 b>b:1"));
    expect(g.faixas.map(f => f.de.id + f.para.id)).toEqual(["ab", "bc"]);
    expect(g.voltas.map(f => f.de.id + f.para.id)).toEqual(["ca", "bb"]);
    expect(g.problemas.join()).toContain("c → a");
    // A volta não empurra a origem do ciclo para a frente das outras.
    expect(camadas(montar(n("a b x y"), l("a>b b>a x>y")))).toEqual({ a: 0, x: 0, b: 1, y: 1 });
    // Só ciclo, sem começo nem fim.
    expect(montar(n("a b"), l("a>b b>a")).faixas).toHaveLength(1);
  });
  it("ligação que contraria a camada informada também conta como volta", () => {
    expect(montar([{ id: "a", layer: 1 }, { id: "b", layer: 0 }], l("a>b")).voltas).toHaveLength(1);
  });
  it("zero, valor inválido, nó que não existe, repetidas e nó repetido", () => {
    const g = montar(n("a b c a"), [...l("a>b:3 a>b:4 a>c:0 a>x:9 b>c:-1"), { source: "b", target: "c", value: Number.NaN }]);
    expect(g.faixas.map(f => f.valor)).toEqual([7]);
    expect(g.nos.map(no => no.id)).toEqual(["a", "b"]);
    expect(g.todas).toHaveLength(2);
    expect(g.problemas).toHaveLength(4);
  });
  it("entrada diferente da saída: vale a maior, e o total conta o que entra no meio do caminho", () => {
    const g = montar(n("a b c d"), l("a>b:100 b>c:120 a>d:50"));
    expect(g.nos.find(no => no.id === "b")).toMatchObject({ valor: 120, entra: 100, sai: 120 });
    expect(g.total).toBe(170);
  });
  it("desfaz os cruzamentos que dá para desfazer", () => {
    const g = montar(n("a b c x y z"), l("a>z b>y c>x"));
    const y = (id: string) => g.nos.findIndex(no => no.id === id);
    expect([y("x") < y("y"), y("a") < y("b")]).toEqual([y("c") < y("b"), y("z") < y("y")]);
    // Na ordem dos dados, se a pessoa pedir.
    expect(montar(n("a b c x y z"), l("a>z b>y c>x"), "data").nos.map(no => no.id).join("")).toBe("abcxyz");
  });
});

describe("dispor", () => {
  it("faixas com espessura proporcional, sem sobrepor nós e dentro da área", () => {
    for (const dados of [{ nodes, links }, grande()]) {
      const g = montar(dados.nodes, dados.links), p = dispor(g, { ...tela, espaco: 6 });
      for (let c = 0; c < g.camadas; c++) {
        const postos = p.nos.filter(x => x.no.camada === c).sort((a, b) => a.y - b.y);
        postos.forEach((x, i) => {
          expect(x.h).toBeCloseTo(x.no.valor * p.escala, 3);
          expect(x.y).toBeGreaterThanOrEqual(-0.01);
          expect(x.y + x.h).toBeLessThanOrEqual(p.atraves + 0.01);
          if (i) expect(x.y - postos[i - 1]!.y - postos[i - 1]!.h).toBeGreaterThan(5.9);
        });
      }
      for (const f of p.faixas) expect(f.espessura).toBeCloseTo(f.faixa.valor * p.escala, 3);
    }
  });
  it("ligação que pula camada desvia do nó do meio", () => {
    const g = montar(n("a b c"), l("a>b:5 b>c:5 a>c:5")), p = dispor(g, tela), b = p.nos.find(x => x.no.id === "b")!;
    const longa = p.faixas.find(f => f.faixa.de.id === "a" && f.faixa.para.id === "c")!;
    const noMeio = longa.pontos.filter(([x]) => Math.abs(x - b.x) < 20);
    expect(noMeio.length).toBeGreaterThan(0);
    for (const [, y] of noMeio) expect(y + longa.espessura <= b.y + 0.01 || y >= b.y + b.h - 0.01).toBe(true);
  });
  it("cresce quando os rótulos não cabem, em vez de sobrepor", () => {
    const muitos = Array.from({ length: 30 }, (_, i) => `a>f${i}:1`).join(" ");
    const g = montar([{ id: "a" }, ...Array.from({ length: 30 }, (_, i) => ({ id: `f${i}` }))], l(muitos));
    const p = dispor(g, { ...tela, rotulos: (_, h) => [Math.max(0, (16 - h) / 2), Math.max(0, (16 - h) / 2)] });
    expect(p.atraves).toBeGreaterThan(480);
    const centros = p.nos.filter(x => x.no.camada === 1).map(x => x.y + x.h / 2).sort((a, b) => a - b);
    centros.slice(1).forEach((y, i) => expect(y - centros[i]!).toBeGreaterThanOrEqual(15.9));
  });
});

describe("trajeto", () => {
  const g = montar(nodes, links), no = (id: string) => g.nos.find(x => x.id === id)!, f = (a: string, b: string) => g.faixas.find(x => x.de.id === a && x.para.id === b)!;
  it("de um nó, para frente e para trás, na proporção que passa por ele", () => {
    const t = trajeto(g, no("whats"));
    expect(t.faixas.get(f("whats", "ia"))).toBe(1);
    // 60 dos 80 da IA vieram do WhatsApp.
    expect(t.faixas.get(f("ia", "ok"))).toBeCloseTo(0.75);
    expect(t.faixas.get(f("gente", "ok"))).toBe(1);
    expect(t.faixas.has(f("site", "ia"))).toBe(false);
    expect(t.nos.get(no("ok"))).toBeCloseTo((72 * 0.75 + 30) / 102);
    // Tudo o que saiu do WhatsApp chega ao fim.
    expect(["ok", "aberto"].reduce((s, id) => s + t.nos.get(no(id))! * no(id).valor, 0)).toBeCloseTo(100);
  });
  it("de uma faixa, só a parte dela", () => {
    const t = trajeto(g, f("ia", "aberto"));
    expect(t.faixas.get(f("ia", "aberto"))).toBe(1);
    expect(t.faixas.get(f("whats", "ia"))).toBeCloseTo(0.1);
    expect(t.faixas.has(f("ia", "ok"))).toBe(false);
    expect(t.nos.get(no("whats"))).toBeCloseTo(0.06);
  });
  it("o que entra ou some no meio do caminho não é contado", () => {
    const g = montar(n("a b c"), l("a>b:50 b>c:100")), t = trajeto(g, g.nos[0]!);
    expect(t.faixas.get(g.faixas[1]!)).toBe(0.5);
  });
});

const area = () => screen.getByRole("group", { name: "Caminho" });
const detalhe = () => document.querySelector("section p")!.textContent;
const Grafico = (p: Partial<SankeyChartProps>) => <SankeyChart label="Caminho" unit="conversas" nodes={nodes} links={links} {...p} />;

describe("SankeyChart", () => {
  it("começa no total, com a maior origem", () => {
    render(<Grafico />);
    expect(document.querySelector("[data-texto]")).toHaveTextContent("120 conversas");
    expect(detalhe()).toBe("WhatsApp é a maior origem, 83% do total");
  });
  it("setas passam pelos nós; para baixo e para cima, pelas ligações do nó", () => {
    render(<Grafico />);
    act(() => area().focus());
    fireEvent.keyDown(area(), { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("100 conversas, WhatsApp, 83% do total");
    fireEvent.keyDown(area(), { key: "ArrowDown" });
    expect(screen.getByRole("status")).toHaveTextContent("60 conversas, De WhatsApp para IA, 60% da origem e 75% do destino");
    fireEvent.keyDown(area(), { key: "ArrowUp" });
    expect(detalhe()).toBe("WhatsApp, 83% do total");
    fireEvent.keyDown(area(), { key: "ArrowDown" });
    fireEvent.keyDown(area(), { key: "ArrowRight" });
    expect(detalhe()).toBe("Site, 17% do total");
  });
  it("Enter escolhe e mantém o caminho ao sair; Esc solta", () => {
    const mudou = vi.fn();
    render(<Grafico onSelectedChange={mudou} />);
    act(() => area().focus());
    fireEvent.keyDown(area(), { key: "ArrowRight" });
    fireEvent.keyDown(area(), { key: "Enter" });
    expect(mudou).toHaveBeenLastCalledWith({ node: "whats" });
    expect(screen.getByRole("status")).toHaveTextContent("Fixado");
    fireEvent.blur(area());
    expect(detalhe()).toBe("Fixado. WhatsApp, 83% do total");
    fireEvent.keyDown(area(), { key: "Escape" });
    expect(mudou).toHaveBeenLastCalledWith(null);
    expect(detalhe()).toContain("maior origem");
  });
  it("apontar lê no cabeçalho, clicar escolhe nó ou faixa, e clicar de novo solta", () => {
    const mudou = vi.fn();
    const { container } = render(<Grafico onSelectedChange={mudou} />);
    fireEvent.pointerOver(screen.getByText("IA"));
    expect(detalhe()).toBe("IA, 67% do total");
    fireEvent.click(screen.getByText("IA"));
    expect(mudou).toHaveBeenLastCalledWith({ node: "ia" });
    const faixa = container.querySelector("path[data-l='0']")!;
    fireEvent.click(faixa);
    expect(mudou).toHaveBeenLastCalledWith({ source: "whats", target: "ia" });
    fireEvent.click(faixa);
    expect(mudou).toHaveBeenLastCalledWith(null);
  });
  it("a escolha pode vir de fora, e uma que não existe mais é ignorada", () => {
    const { rerender } = render(<Grafico selected={{ source: "site", target: "ia" }} />);
    expect(detalhe()).toBe("Fixado. De Site para IA, 100% da origem e 25% do destino");
    rerender(<Grafico selected={{ node: "sumiu" }} />);
    expect(detalhe()).toContain("maior origem");
  });
  it("entrada diferente da saída aparece na leitura", () => {
    render(<Grafico nodes={n("a b c")} links={l("a>b:100 b>c:80")} selected={{ node: "b" }} />);
    expect(detalhe()).toBe("Fixado. b, 100% do total. Entram 100 e saem 80");
  });
  it("tabela com todas as ligações, também as que ficaram fora do desenho", () => {
    render(<Grafico nodes={n("a b c")} links={l("a>b:10 b>c:10 c>a:4 a>c:0")} />);
    expect(screen.getByText("1 ligação que volta ficou fora do desenho. Ela está na tabela.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    const linhas = within(screen.getByRole("table")).getAllByRole("row").map(r => r.textContent);
    expect(linhas).toEqual(["CaminhoValorDa origem", "a para b10100%", "b para c10100%", "c para a440%", "a para c00%"]);
  });
  it("sem nada para desenhar fica vazio, e dados estranhos avisam em desenvolvimento", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Grafico links={[]} />);
    expect(screen.getByText("Nada para mostrar neste período")).toBeInTheDocument();
    expect(aviso).not.toHaveBeenCalled();
    rerender(<Grafico links={[]} status="refreshing" />);
    expect(screen.getByText("Nada para mostrar neste período")).toBeInTheDocument();
    rerender(<Grafico links={[...links, { source: "ia", target: "fantasma", value: 3 }]} />);
    expect(aviso).toHaveBeenCalledOnce();
    expect(aviso.mock.calls[0]![0]).toContain("ia → fantasma");
  });
  it("cores por nó, camada, origem e destino", () => {
    const faixas = () => [...new Set([...document.querySelectorAll("[class*=fundo] path")].map(p => p.getAttribute("style")!.match(/red|blue|gold|teal|neutra/)?.[0]))];
    const cor = (id: string) => document.querySelector(`[data-no='${id}']`)!.getAttribute("style");
    const cores = ["red", "blue", "gold"];
    const { rerender } = render(<Grafico colors={cores} />);
    expect([cor("whats"), cor("site"), cor("ia")]).toEqual(["fill: red;", "fill: blue;", "fill: gold;"]);
    rerender(<Grafico colors={cores} colorBy="target" />);
    expect(cor("whats")).toContain("neutra");
    rerender(<Grafico colors={cores} colorBy="layer" />);
    expect([cor("site"), cor("gente"), cor("ok")]).toEqual(["fill: red;", "fill: blue;", "fill: gold;"]);
    rerender(<Grafico colors={{ ia: "red", gente: "teal" }} />);
    expect(cor("whats")).toContain("neutra");
    // Sem cor na origem, a faixa leva a do destino.
    expect(faixas()).toEqual(["red", "teal"]);
  });
  it("textos, números e resumo se trocam", () => {
    render(<Grafico formatValue={v => `R$ ${v}`} unit="" summary="Tudo de dezembro" labels={{ node: (nome, parte) => `${nome} (${parte})`, selected: "Preso" }} selected={{ node: "ia" }} />);
    expect(document.querySelector("[data-texto]")).toHaveTextContent("R$ 80");
    expect(detalhe()).toBe("Preso. IA (67%)");
  });
});

provarContrato("SankeyChart", extras => <SankeyChart label="Caminho" nodes={nodes} links={l("whats>ia:5 ia>ok:4 ok>whats:1")} tableToggle={false} {...extras} />, ["header", "title", "value", "detail", "actions", "plot", "node", "link", "label", "note"]);
