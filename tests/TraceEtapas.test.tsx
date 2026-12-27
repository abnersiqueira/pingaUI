import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Trace, formatDuration, type TraceLabels, type TraceStep } from "../src";
import { situacoes, textosSituacao } from "../src/ia/situacao";
import { VozContexto } from "../src/ia/voz";
import { provarContrato } from "./apoio-contrato";

const passo = (id: string, status: TraceStep["status"], mais?: Partial<TraceStep>): TraceStep => ({ id, title: `Etapa ${id}`, status, ...mais });
const feitos = (n: number, de = 0) => Array.from({ length: n }, (_, i) => passo(`f${i + de}`, "success", { duration: 100 }));
const aviso = () => screen.getByRole("status").textContent;
const linhas = () => screen.getAllByRole("listitem").map(li => li.textContent);
const cliques = async (nome: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole("button", { name: nome })); });

provarContrato("Trace", extras => (
  <Trace {...extras} summary defaultOpen steps={[
    passo("a", "error", { result: "3 linhas", detail: "Detalhe", input: { a: 1 }, output: "ok", icon: <i />, onRetry: () => {}, steps: [passo("b", "timeout")] }),
  ]} />
), ["summary", "list", "step", "row", "mark", "icon", "title", "result", "side", "content", "data", "actions", "hint"]);

describe("situações", () => {
  it("cada uma tem texto e desenho próprios, sem depender da cor", () => {
    const { container } = render(<Trace steps={situacoes.map(s => passo(s, s))} />);
    expect(linhas().map((l, i) => l!.includes(textosSituacao[situacoes[i]!]))).toEqual(situacoes.map(() => true));
    const desenhos = [...container.querySelectorAll("svg[data-status]")].map(s => s.innerHTML);
    expect(new Set(desenhos).size).toBe(8);
  });
  it("sem resposta avisa que a ação pode ter acontecido", () => {
    render(<Trace steps={[passo("a", "timeout"), passo("b", "error")]} />);
    expect(screen.getAllByText(/pode ter acontecido/)).toHaveLength(1);
  });
  it("tipos: rótulos parciais e só com as quatro chaves antigas compilam", () => {
    const antigas: TraceLabels = { pending: "A", running: "B", success: "C", error: "D" };
    render(<><Trace label="x" steps={[passo("a", "denied")]} labels={{ denied: "Barrado" }} /><Trace label="y" steps={[passo("a", "error"), passo("b", "waiting")]} labels={antigas} /></>);
    expect(linhas()).toEqual(["Etapa a, Barrado", "Etapa a, D", "Etapa b, Esperando você"]);
  });
});

describe("anúncio", () => {
  it("erro antigo seguido de espera: anuncia a espera", () => {
    const { rerender } = render(<Trace steps={[passo("a", "error"), passo("b", "running")]} />);
    rerender(<Trace steps={[passo("a", "error"), passo("b", "waiting")]} />);
    expect(aviso()).toBe("Etapa b: Esperando você");
    rerender(<Trace steps={[passo("a", "error"), passo("b", "success"), passo("c", "running")]} />);
    expect(aviso()).toBe("Etapa c: Em andamento");
  });
  it("uma falha que chega junto com o próximo passo também é dita, uma vez", () => {
    const { rerender } = render(<Trace steps={[passo("a", "running"), passo("b", "pending")]} />);
    rerender(<Trace steps={[passo("a", "error"), passo("b", "running")]} />);
    expect(aviso()).toBe("Etapa a: Falhou. Etapa b: Em andamento");
    rerender(<Trace steps={[passo("a", "error"), passo("b", "denied")]} />);
    expect(aviso()).toBe("Etapa b: Recusado");
  });
  it("dentro de quem já anuncia, fica calado", () => {
    const arvore = (s: TraceStep["status"]) => <VozContexto.Provider value><Trace steps={[passo("a", s)]} /></VozContexto.Provider>;
    const { rerender } = render(arvore("running"));
    rerender(arvore("error"));
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("tempo decorrido", () => {
  beforeEach(() => { vi.useFakeTimers({ now: 1_800_000_000_000 }); });
  afterEach(() => { vi.useRealTimers(); });

  it("anda sozinho só em andamento ou esperando, e não é anunciado", () => {
    const { rerender } = render(<Trace steps={[passo("a", "running", { startedAt: Date.now() - 12_000 })]} />);
    expect(screen.getByText("12 s")).toHaveAttribute("aria-hidden", "true");
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByText("15 s")).toBeInTheDocument();
    expect(aviso()).toBe("");
    rerender(<Trace steps={[passo("a", "success", { startedAt: 0, duration: 15_200 })]} />);
    expect(screen.getByText("15,2 s")).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("relógio do servidor adiantado não dá tempo negativo, e o servidor não escreve tempo", () => {
    const steps = [passo("a", "waiting", { startedAt: Date.now() + 60_000 })];
    const { container } = render(<Trace steps={steps} />);
    expect(container).not.toHaveTextContent("-");
    expect(renderToString(<Trace steps={[passo("a", "running", { startedAt: Date.now() - 12_000 })]} />)).not.toContain("12 s");
  });
  it("só o tempo redesenha a cada segundo, não a linha", () => {
    const desenhos = vi.fn(() => null);
    render(<Trace steps={[passo("a", "running", { startedAt: Date.now() })]} renderMark={desenhos} />);
    const antes = desenhos.mock.calls.length;
    act(() => { vi.advanceTimersByTime(5000); });
    expect(desenhos).toHaveBeenCalledTimes(antes);
  });
  it("horas não viram milhares de minutos", () => {
    expect([3_600_000, 3_900_000, 90_000_000].map(formatDuration)).toEqual(["1 h", "1 h 5 min", "25 h"]);
  });
});

describe("repetir e cancelar", () => {
  it("cada situação oferece só a ação que faz sentido, e só com o evento", () => {
    const acoes = { onRetry: () => {}, onCancel: () => {} };
    render(<Trace steps={situacoes.map(s => passo(s, s, acoes))} />);
    const por = Object.fromEntries(screen.getAllByRole("listitem").map((li, i) => [situacoes[i], within(li).queryAllByRole("button").map(b => b.textContent).join()]));
    expect(por).toEqual({ pending: "Cancelar", running: "Cancelar", waiting: "Cancelar", success: "", error: "Repetir", denied: "", cancelled: "Repetir", timeout: "Repetir" });
    expect(screen.getByRole("button", { name: "Repetir: Etapa error" })).toBeInTheDocument();
  });
  it("clique duplo repete uma vez, e o botão ocupado não perde o foco", async () => {
    let soltar = () => {};
    const onRetry = vi.fn(() => new Promise<void>(ok => { soltar = ok; }));
    render(<Trace steps={[passo("a", "error", { onRetry })]} />);
    const botao = screen.getByRole("button", { name: /Repetir/ });
    act(() => botao.focus());
    await cliques(/Repetir/); await cliques(/Repetir/);
    expect(onRetry).toHaveBeenCalledOnce();
    expect(botao).toHaveFocus();
    await act(async () => soltar());
  });
  it("se o pedido falha, diz e deixa tentar outra vez", async () => {
    const onCancel = vi.fn().mockRejectedValue(new Error("TypeError: fetch"));
    render(<Trace steps={[passo("a", "running", { onCancel })]} />);
    await cliques(/Cancelar/);
    expect(screen.getByRole("alert")).toHaveTextContent("Não deu certo. Tente de novo.");
    await cliques(/Cancelar/);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
  it("a ação usa sempre a função mais nova, mesmo sem redesenhar a linha", async () => {
    const velha = vi.fn(), nova = vi.fn();
    const { rerender } = render(<Trace steps={[passo("a", "error", { onRetry: velha })]} />);
    rerender(<Trace steps={[passo("a", "error", { onRetry: nova })]} />);
    await cliques(/Repetir/);
    expect([velha.mock.calls.length, nova.mock.calls.length]).toEqual([0, 1]);
  });
  it("quando o botão some, o foco fica na etapa, e não no body nem em Cancelar", () => {
    const { rerender } = render(<Trace steps={[passo("a", "error", { onRetry: () => {}, onCancel: () => {}, detail: "x" }), passo("b", "error", { onRetry: () => {} })]} />);
    act(() => screen.getByRole("button", { name: "Repetir: Etapa a" }).focus());
    rerender(<Trace steps={[passo("a", "running", { onRetry: () => {}, onCancel: () => {}, detail: "x" }), passo("b", "error", { onRetry: () => {} })]} />);
    expect(screen.getByRole("button", { name: /^Etapa a/ })).toHaveFocus();
    act(() => screen.getByRole("button", { name: "Repetir: Etapa b" }).focus());
    rerender(<Trace steps={[passo("a", "success"), passo("b", "success")]} />);
    expect(screen.getAllByRole("listitem")[1]).toHaveFocus();
  });
});

describe("entrada e saída", () => {
  it("abre ao pedir: objeto simples vira lista legível, o resto vira JSON", async () => {
    render(<Trace labels={{ output: "Resposta" }} steps={[passo("a", "success", { input: { Filtro: "Vencidas", ativo: true, total: 189.9, nota: null }, output: { itens: [{ id: 1042 }] } })]} />);
    expect(screen.queryByText("Vencidas")).toBeNull();
    await cliques(/Etapa a/);
    expect([...document.querySelectorAll("dt")].map(d => `${d.textContent}=${d.nextElementSibling!.textContent}`)).toEqual(["Filtro=Vencidas", "ativo=Sim", "total=189,9", "nota=vazio"]);
    expect(screen.getByText("Resposta")).toBeInTheDocument();
    expect(document.querySelector("pre")).toHaveTextContent('"id": 1042');
  });
  it("texto enorme é cortado com aviso, e valor circular não derruba a tela", async () => {
    const volta: Record<string, unknown> = {}; volta.eu = volta;
    render(<Trace steps={[passo("a", "error", { input: volta, output: "x".repeat(1_000_000) })]} />);
    expect(document.querySelectorAll("pre")[1]!.textContent).toHaveLength(20_000);
    expect(screen.getByText(/20 mil/)).toBeInTheDocument();
  });
  it("conteúdo hostil é texto", () => {
    render(<Trace steps={[passo("a", "error", { output: "<img src=x onerror=alert(1)>" })]} />);
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("collapse", () => {
  it("200 concluídas: até 6 linhas à vista; o grupo abre e mostra todas", async () => {
    render(<Trace collapse steps={feitos(200)} />);
    expect(linhas()).toHaveLength(4);
    expect(linhas()[0]).toBe("197 etapas concluídas, 19,7 s");
    await cliques(/197 etapas/);
    expect(linhas()).toHaveLength(201);
  });
  it("esperando, em andamento e com problema aparecem sempre, na ordem", () => {
    const steps = [...feitos(50), passo("x", "error"), ...feitos(100, 50), passo("y", "denied"), passo("w", "waiting"), passo("r", "running"), passo("p", "pending")];
    render(<Trace collapse={2} steps={steps} />);
    expect(linhas().map(l => l!.split(",")[0])).toEqual(["50 etapas concluídas", "Etapa x", "98 etapas concluídas", "Etapa f148", "Etapa f149", "Etapa y", "Etapa w", "Etapa r", "Etapa p"]);
  });
  it("não agrupa uma etapa só, nem sem pedir", () => {
    const { rerender } = render(<Trace collapse steps={feitos(4)} />);
    expect(linhas()).toHaveLength(4);
    rerender(<Trace steps={feitos(40)} />);
    expect(linhas()).toHaveLength(40);
  });
  it("a etapa que a pessoa abriu não some para dentro do grupo", async () => {
    const com = (n: number) => <Trace collapse={1} steps={feitos(n).map(p => ({ ...p, detail: `Detalhe ${p.id}` }))} />;
    const { rerender } = render(com(5));
    await cliques(/Etapa f4/);
    rerender(com(20));
    expect(screen.getByText("Detalhe f4")).toBeInTheDocument();
    // Dentro do grupo, abrir não tira a etapa do lugar.
    await cliques(/14 etapas/);
    await cliques(/Etapa f7/);
    expect(screen.getByRole("button", { name: /14 etapas/ })).toBeInTheDocument();
  });
  it("aberto, o grupo continua aberto quando cresce", async () => {
    const { rerender } = render(<Trace collapse steps={feitos(10)} />);
    await cliques(/7 etapas/);
    rerender(<Trace collapse steps={feitos(12)} />);
    expect(screen.getByRole("button", { name: /9 etapas/ })).toHaveAttribute("aria-expanded", "true");
  });
});

describe("etapas de dentro", () => {
  it("uma espera ou falta de resposta lá dentro abre as de fora", () => {
    const arvore = (s: TraceStep["status"]) => <Trace steps={[passo("a", "running", { steps: [passo("b", "running", { steps: [passo("c", s)] })] })]} />;
    const { rerender } = render(arvore("running"));
    expect(screen.queryByText("Etapa c")).toBeNull();
    rerender(arvore("waiting"));
    expect(screen.getByText("Etapa c")).toBeInTheDocument();
    rerender(arvore("timeout"));
    expect(screen.getByText("Etapa c")).toBeInTheDocument();
  });
});

describe("resumo em uma linha", () => {
  const cabeca = () => screen.getAllByRole("button")[0]!;
  const andando = [passo("a", "success", { duration: 7000 }), passo("b", "running")], fim = [passo("a", "success", { duration: 7000 }), passo("b", "success", { duration: 5000 })];

  it("mostra a etapa da vez; quando tudo dá certo, recolhe", async () => {
    const { unmount } = render(<Trace summary steps={andando} />);
    expect(cabeca()).toHaveTextContent(/^Em andamento$/);
    expect(cabeca()).toHaveAttribute("aria-expanded", "true");
    await cliques("Em andamento");
    expect(cabeca()).toHaveTextContent("Etapa b, Em andamento");
    unmount();
    const { rerender } = render(<Trace summary steps={andando} />);
    rerender(<Trace summary steps={fim} />);
    expect(cabeca()).toHaveTextContent("2 etapas em 12 s");
    expect(cabeca()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list")).toBeNull();
  });
  it("entre uma etapa e outra, com `running`, não recolhe nem anuncia o fim", () => {
    const { rerender } = render(<Trace summary running steps={andando} />);
    rerender(<Trace summary running steps={fim} />);
    expect(cabeca()).toHaveTextContent("Em andamento");
    expect(cabeca()).toHaveAttribute("aria-expanded", "true");
    expect(aviso()).toBe("");
    rerender(<Trace summary steps={fim} />);
    expect(cabeca()).toHaveAttribute("aria-expanded", "false");
    expect(aviso()).toBe("Concluído");
  });
  it("com problema ou com o foco dentro, continua aberto", () => {
    const { rerender, unmount } = render(<Trace summary steps={andando} />);
    rerender(<Trace summary steps={[fim[0]!, passo("b", "error")]} />);
    expect(cabeca()).toHaveAttribute("aria-expanded", "true");
    expect(cabeca()).toHaveTextContent("1 com problema");
    unmount();
    const com = (s: TraceStep["status"]) => <Trace summary steps={[passo("a", s, { detail: "x" })]} />;
    const outro = render(com("running"));
    act(() => screen.getByRole("button", { name: /Etapa a.*/, expanded: false }).focus());
    outro.rerender(com("success"));
    expect(cabeca()).toHaveAttribute("aria-expanded", "true");
  });
  it("a escolha da pessoa vale mais, e dá para controlar de fora", async () => {
    const onOpenChange = vi.fn();
    const { rerender, unmount } = render(<Trace summary steps={andando} onOpenChange={onOpenChange} />);
    await cliques("Em andamento");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await cliques(/Etapa b/);
    rerender(<Trace summary steps={fim} />);
    expect(cabeca()).toHaveAttribute("aria-expanded", "true");
    unmount();
    render(<Trace summary open={false} steps={andando} onOpenChange={onOpenChange} />);
    await cliques(/Etapa b/);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(cabeca()).toHaveAttribute("aria-expanded", "false");
  });
  it("etapas ao mesmo tempo não somam: conta do começo da primeira ao fim da última", () => {
    render(<Trace summary steps={[passo("a", "success", { startedAt: 1000, duration: 4000 }), passo("b", "success", { startedAt: 2000, duration: 5000 })]} />);
    expect(cabeca()).toHaveTextContent("2 etapas em 6 s");
  });
  it("uma etapa, texto próprio e tempo informado", () => {
    const { rerender } = render(<Trace summary steps={[passo("a", "success")]} />);
    expect(cabeca()).toHaveTextContent(/^1 etapa/);
    rerender(<Trace summary duration={90_000} steps={fim} labels={{ summary: (n, tempo) => `${n} passos, ${tempo}` }} />);
    expect(cabeca()).toHaveTextContent("2 passos, 1 min 30 s");
  });
});

describe("medida: 200 etapas, uma mudando", () => {
  it.each([["sem trocar as outras", false], ["com a lista inteira recriada", true]])("%s, redesenha 1 linha por mudança", (_, recriar) => {
    const desenhos = vi.fn(() => undefined);
    let steps = [...feitos(199), passo("viva", "running", { result: "0" })];
    const { rerender } = render(<StrictMode><Trace steps={steps} renderMark={desenhos} /></StrictMode>);
    desenhos.mockClear();
    for (let i = 1; i <= 10; i++) {
      steps = steps.map(s => s.id === "viva" ? { ...s, result: String(i) } : recriar ? { ...s, onRetry: () => {} } : s);
      rerender(<StrictMode><Trace steps={steps} renderMark={desenhos} labels={{ running: "Fazendo" }} classNames={{ row: "x" }} /></StrictMode>);
      if (i === 1) desenhos.mockClear();
    }
    // O StrictMode desenha duas vezes: 9 mudanças, 18 chamadas.
    expect(desenhos.mock.calls.length).toBe(18);
    expect(screen.getByText("10")).toBeInTheDocument();
  });
});
