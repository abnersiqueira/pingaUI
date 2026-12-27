import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TaskActivity, type TaskActivityProps, type TaskActivityItem } from "../src";
import { provarContrato } from "./apoio-contrato";

const { desenhos } = vi.hoisted(() => ({ desenhos: [] as unknown[] }));
vi.mock("../src/componentes/task-activity/Marca", () => ({ Marca: ({ progresso }: { progresso?: number }) => { desenhos.push(progresso); return <svg />; } }));

const tarefa = (id: string, extra: Partial<TaskActivityItem> = {}): TaskActivityItem => ({ id, title: `Tarefa ${id}`, status: "running", ...extra });
const pilula = () => screen.getByRole("button", { expanded: false });
const linhas = () => screen.getAllByRole("listitem").map(l => l.textContent);
const fala = () => screen.getByRole("status").textContent;
const passar = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const clicar = (nome: string | RegExp) => fireEvent.click(screen.getByRole("button", { name: nome }), { detail: 1 });

provarContrato("TaskActivity", extras => <TaskActivity defaultOpen onRetry={() => {}} tasks={[tarefa("a", { status: "failed" })]} {...extras} />, ["bar", "pill", "list", "row", "action"]);

describe("TaskActivity", () => {
  beforeEach(() => { vi.useFakeTimers(); desenhos.length = 0; });
  afterEach(() => vi.useRealTimers());

  it("sem tarefa não mostra nada, mas a região que fala já existe", () => {
    render(<TaskActivity tasks={[]} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("uma tarefa: nome e porcentagem; várias: quantas são e quantas falharam, sem média", () => {
    const { rerender } = render(<TaskActivity tasks={[tarefa("a", { progress: 41.7 })]} />);
    expect(pilula()).toHaveTextContent("Tarefa a");
    expect(pilula()).toHaveTextContent("41%");
    expect(pilula()).toHaveAccessibleName(/^Tarefa a/);
    expect(pilula()).not.toHaveAccessibleName(/41/);
    rerender(<TaskActivity tasks={[tarefa("a", { progress: 41 }), tarefa("b", { status: "failed" }), tarefa("c")]} />);
    expect(pilula()).toHaveAccessibleName("3 tarefas, 1 falhou");
    expect(pilula()).not.toHaveTextContent("%");
    rerender(<TaskActivity tasks={[tarefa("a"), tarefa("b", { status: "failed" }), tarefa("c", { status: "partial" })]} />);
    expect(pilula()).toHaveAccessibleName("3 tarefas, 2 com falhas");
    rerender(<TaskActivity tasks={[tarefa("a", { status: "offline" }), tarefa("b")]} />);
    expect(pilula()).toHaveAccessibleName("2 tarefas, sem conexão");
  });

  it("a mais nova entra em cima e ninguém troca de lugar, mesmo que o sistema mande em outra ordem", () => {
    const { rerender } = render(<StrictMode><TaskActivity open tasks={[tarefa("a"), tarefa("b")]} /></StrictMode>);
    const nomes = () => linhas().map(l => l!.match(/Tarefa (.)/)![1]).join("");
    expect(nomes()).toBe("ab");
    rerender(<StrictMode><TaskActivity open tasks={[tarefa("b"), tarefa("a"), tarefa("c")]} /></StrictMode>);
    expect(nomes()).toBe("cab");
    rerender(<StrictMode><TaskActivity open tasks={[tarefa("c"), tarefa("b", { status: "failed" }), tarefa("a")]} /></StrictMode>);
    expect(nomes()).toBe("cab");
  });

  it("o progresso não anda para trás, e recomeça ao tentar de novo", () => {
    const ver = (progress: number, status: TaskActivityItem["status"] = "running") => <TaskActivity open tasks={[tarefa("a", { progress, status })]} />;
    const { rerender } = render(ver(60));
    rerender(ver(40));
    expect(linhas()[0]).toContain("60%");
    rerender(ver(140));
    expect(linhas()[0]).toContain("100%");
    rerender(ver(60, "failed"));
    expect(linhas()[0]).not.toContain("%");
    rerender(ver(5));
    expect(linhas()[0]).toContain("5%");
    rerender(ver(Number.NaN));
    expect(linhas()[0]).toContain("5%");
  });

  it("só redesenha a linha cuja porcentagem inteira mudou, mesmo com objetos e textos novos a cada vez", () => {
    const ver = (n: number) => <TaskActivity open labels={{ cancel: "Parar" }} classNames={{ row: "x" }} onCancel={() => {}} tasks={Array.from({ length: 20 }, (_, i) => tarefa(`${i}`, { progress: i === 7 ? n : 10, actions: [{ label: "Ver", onAction: () => {} }] }))} />;
    const { rerender } = render(ver(50));
    desenhos.length = 0;
    rerender(ver(50.4));
    // Só o desenho da pílula.
    expect(desenhos).toHaveLength(1);
    desenhos.length = 0;
    rerender(ver(51));
    expect(desenhos.filter(d => d !== undefined)).toEqual([51]);
  });

  it("a conclusão sai em 4 s e avisa; falha e conclusão com ação ficam", () => {
    const sair = vi.fn();
    render(<TaskActivity open onDismiss={sair} tasks={[tarefa("a", { status: "done" }), tarefa("b", { status: "failed" }), tarefa("c", { status: "done", actions: [{ label: "Baixar", onAction: () => {} }] }), tarefa("d", { status: "partial" })]} />);
    passar(3500);
    expect(linhas()).toHaveLength(4);
    passar(600);
    expect(sair.mock.calls).toEqual([["a"]]);
    passar(60_000);
    expect(linhas()).toHaveLength(3);
    expect(sair).toHaveBeenCalledTimes(1);
  });

  it("falha dispensada volta se a tarefa falhar outra vez", () => {
    const ver = (status: TaskActivityItem["status"]) => <TaskActivity open tasks={[tarefa("a", { status }), tarefa("b")]} />;
    const { rerender } = render(ver("failed"));
    clicar("Dispensar: Tarefa a");
    expect(linhas()).toHaveLength(1);
    rerender(ver("running"));
    rerender(ver("failed"));
    expect(linhas()).toHaveLength(2);
  });

  it("anuncia início, falha e fim, junto; nunca a porcentagem, nem o que já estava lá", () => {
    const ver = (...tasks: TaskActivityItem[]) => <TaskActivity tasks={tasks} />;
    const { rerender } = render(ver(tarefa("a", { progress: 1 })));
    passar(2000);
    expect(fala()).toBe("");
    rerender(ver(tarefa("a", { progress: 50 }), tarefa("b"), tarefa("c")));
    passar(1000);
    expect(fala()).toBe("2 tarefas iniciadas");
    rerender(ver(tarefa("a", { status: "failed", detail: "Falta a coluna e-mail" }), tarefa("b", { progress: 9 }), tarefa("c")));
    rerender(ver(tarefa("a", { status: "failed", detail: "Falta a coluna e-mail" }), tarefa("b", { status: "done" }), tarefa("c")));
    passar(1000);
    expect(fala()).toBe("Tarefa a: falhou. Falta a coluna e-mail. Tarefa b: concluída");
    rerender(ver(tarefa("c", { status: "cancelling" })));
    rerender(ver());
    passar(1000);
    expect(fala()).toBe("Tarefa c: cancelada");
  });

  it("Cancelar que virou Tentar de novo na hora do clique não faz nada; depois, faz", () => {
    const tentar = vi.fn(), cancelar = vi.fn();
    const ver = (status: TaskActivityItem["status"]) => <TaskActivity open onCancel={cancelar} onRetry={tentar} tasks={[tarefa("a", { status }), tarefa("b")]} />;
    const { rerender } = render(ver("running"));
    clicar("Cancelar: Tarefa a");
    expect(cancelar).toHaveBeenCalledWith("a");
    rerender(ver("cancelling"));
    const parado = screen.getByRole("button", { name: "Cancelar: Tarefa a" });
    expect(parado).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(parado, { detail: 1 });
    expect(cancelar).toHaveBeenCalledTimes(1);
    passar(2000);
    rerender(ver("failed"));
    passar(200);
    clicar("Tentar de novo: Tarefa a");
    clicar("Dispensar: Tarefa a");
    expect(tentar).not.toHaveBeenCalled();
    expect(linhas()).toHaveLength(2);
    passar(700);
    clicar("Tentar de novo: Tarefa a");
    expect(tentar).toHaveBeenCalledWith("a");
  });

  it("cliques seguidos no mesmo ponto não cancelam a tarefa que subiu, até o ponteiro andar; teclado e dispensar seguem", () => {
    const cancelar = vi.fn(), sair = vi.fn(), ids = ["a", "b", "c"];
    const ver = (quais: string[], status: TaskActivityItem["status"] = "running") => <TaskActivity open onCancel={cancelar} onDismiss={sair} tasks={quais.map(id => tarefa(id, { status }))} />;
    const { rerender } = render(ver(ids)), botao = (id: string, nome = "Cancelar") => screen.getByRole("button", { name: `${nome}: Tarefa ${id}` });
    const mouse = (alvo: Element, clientX = 300) => { const e = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, clientX, clientY: 40 }); Object.defineProperty(e, "pointerType", { value: "mouse" }); fireEvent(alvo, e); };
    mouse(botao("a"));
    rerender(ver(["b", "c"]));
    passar(5000);
    mouse(botao("b"));
    expect(cancelar.mock.calls).toEqual([["a"]]);
    fireEvent.pointerMove(screen.getByRole("list"), { clientX: 300, clientY: 80 });
    mouse(botao("b"));
    expect(cancelar.mock.calls).toEqual([["a"], ["b"]]);
    rerender(ver(["c"]));
    passar(700);
    fireEvent.click(botao("c"), { detail: 0 });
    expect(cancelar).toHaveBeenCalledTimes(3);
    rerender(ver(ids, "failed"));
    passar(700);
    for (const id of ids) mouse(botao(id, "Dispensar"));
    expect(sair).toHaveBeenCalledTimes(3);
  });

  it("ação da tarefa chama a função mais nova", () => {
    const velha = vi.fn(), nova = vi.fn();
    const ver = (onAction: () => void) => <TaskActivity open tasks={[tarefa("a", { status: "done", actions: [{ label: "Baixar", onAction }] })]} />;
    const { rerender } = render(ver(velha));
    rerender(ver(nova));
    clicar("Baixar: Tarefa a");
    expect(nova).toHaveBeenCalledOnce();
    expect(velha).not.toHaveBeenCalled();
  });

  it("abre, Esc recolhe só com o foco dentro, e o foco nunca cai na página", () => {
    const mudar = vi.fn();
    function Tela() {
      const [tasks, setTasks] = useState([tarefa("a", { status: "failed" }), tarefa("b", { status: "failed" })]);
      return <><input aria-label="fora" /><TaskActivity onOpenChange={mudar} tasks={tasks} onDismiss={id => setTasks(l => l.filter(x => x.id !== id))} /></>;
    }
    render(<Tela />);
    const fora = screen.getByLabelText("fora");
    act(() => fora.focus());
    act(() => pilula().focus());
    fireEvent.click(pilula());
    expect(mudar).toHaveBeenLastCalledWith(true);
    act(() => fora.focus());
    fireEvent.keyDown(fora, { key: "Escape" });
    expect(screen.getByRole("list")).toBeInTheDocument();
    act(() => screen.getByRole("button", { name: "Dispensar: Tarefa a" }).focus());
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("list")).toBeNull();
    expect(pilula()).toHaveFocus();
    fireEvent.click(pilula());
    for (const nome of ["a", "b"]) {
      const x = screen.getByRole("button", { name: `Dispensar: Tarefa ${nome}` });
      act(() => x.focus());
      fireEvent.click(x);
      expect(document.body).not.toHaveFocus();
    }
    expect(screen.queryByRole("button")).toBeNull();
    expect(fora).toHaveFocus();
  });

  it("sem onCancel ou onRetry, ou com canCancel falso, o botão não aparece", () => {
    const { rerender } = render(<TaskActivity open tasks={[tarefa("a"), tarefa("b", { status: "failed" })]} />);
    expect(screen.queryByRole("button", { name: /^(Cancelar|Tentar)/ })).toBeNull();
    rerender(<TaskActivity open onCancel={() => {}} onRetry={() => {}} tasks={[tarefa("a", { canCancel: false }), tarefa("b", { status: "failed", canRetry: false }), tarefa("c", { status: "queued" })]} />);
    expect(screen.getAllByRole("button", { name: /^(Cancelar|Tentar)/ }).map(b => b.getAttribute("aria-label"))).toEqual(["Cancelar: Tarefa c"]);
  });

  it("encaixada: a lista abre em um painel com nome", () => {
    render(<TaskActivity placement="inline" tasks={[tarefa("a"), tarefa("b")]} />);
    fireEvent.click(pilula());
    expect(within(screen.getByRole("group", { name: "Tarefas" })).getAllByRole("listitem")).toHaveLength(2);
  });

  it("textos podem ser trocados", () => {
    const labels: TaskActivityProps["labels"] = { cancel: "Parar", running: "Trabalhando", summary: tasks => `${tasks.length} envios` };
    const { rerender } = render(<TaskActivity open labels={labels} onCancel={() => {}} tasks={[tarefa("a")]} />);
    expect(linhas()[0]).toContain("Trabalhando");
    expect(screen.getByRole("button", { name: "Parar: Tarefa a" })).toBeInTheDocument();
    rerender(<TaskActivity labels={labels} tasks={[tarefa("a"), tarefa("b")]} />);
    expect(pilula()).toHaveAccessibleName("2 envios");
  });
});
