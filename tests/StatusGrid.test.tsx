import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StatusGrid, type StatusGridItem, type StatusGridProps, type StatusGridStatus } from "../src";
import { alocar } from "../src/componentes/status-grid/vagas";
import { provarContrato } from "./apoio-contrato";

const situacoes: StatusGridStatus[] = [{ id: "ia", label: "Com a IA" }, { id: "espera", label: "Espera uma pessoa", tone: "warning" }, { id: "falhou", label: "Falhou", tone: "danger" }];
const itens: StatusGridItem[] = [
  { id: "a", label: "Padaria Aurora", status: "ia" }, { id: "b", label: "Hotel Maré", status: "falhou" }, { id: "c", label: "Rede Pão", status: "ia" },
  { id: "d", label: "Clínica Sol", status: "espera" }, { id: "e", label: "Óticas Lume", status: "ia" },
];
const Mosaico = (p: Partial<StatusGridProps>) => <StatusGrid label="Conversas" unit={{ one: "conversa", other: "conversas" }} statuses={situacoes} items={itens} data-testid="g" {...p} />;
const area = () => screen.getByRole("group", { name: "Conversas" });
const celulas = () => [...screen.getByTestId("g").querySelectorAll<HTMLElement>("[data-i]")];
const leitura = () => { const g = screen.getByTestId("g"); return [g.querySelector("[data-texto]")!.textContent, g.querySelector("h3 ~ p")!.textContent]; };
const teclar = (...teclas: string[]) => { act(() => area().focus()); for (const key of teclas) fireEvent.keyDown(area(), { key }); };
const legenda = (nome: string) => screen.getByRole("button", { name: new RegExp(`^${nome}`) });

describe("vagas", () => {
  it("quem sai deixa a vaga, quem chega ocupa a primeira livre, e ninguém muda de lugar", () => {
    const antes = alocar([], ["a", "b", "c", "d"]);
    expect(antes).toEqual(["a", "b", "c", "d"]);
    expect(alocar(antes, ["d", "a", "c"])).toEqual(["a", null, "c", "d"]);
    expect(alocar(["a", null, "c", "d"], ["a", "c", "d", "x", "y"])).toEqual(["a", "x", "c", "d", "y"]);
  });
  it("não guarda vaga no fim, nem desenha duas vezes o mesmo id", () => {
    expect(alocar(["a", "b", "c"], ["a"])).toEqual(["a"]);
    expect(alocar(["a"], [])).toEqual([]);
    expect(alocar([], ["a", "a", "b"])).toEqual(["a", "b"]);
  });
});

describe("StatusGrid", () => {
  provarContrato("StatusGrid", extras => <StatusGrid label="Conversas" statuses={situacoes} items={itens} {...extras} />, ["header", "title", "value", "detail", "actions", "plot", "status", "cell"]);

  it("parado, diz o total; a legenda conta cada situação", () => {
    render(<Mosaico />);
    expect(leitura()).toEqual(["5", "conversas"]);
    expect(legenda("Com a IA")).toHaveTextContent("3");
    expect(legenda("Falhou")).toHaveTextContent("1");
  });
  it("uma só: a unidade fica no singular", () => {
    render(<Mosaico items={[itens[0]!]} />);
    expect(leitura()).toEqual(["1", "conversa"]);
  });
  it("o ponteiro lê o item, com a situação e o detalhe, e ao sair volta ao total", () => {
    render(<Mosaico describe={i => `há ${i.id === "b" ? 6 : 1} min`} />);
    fireEvent.pointerOver(celulas()[1]!, { pointerType: "mouse" });
    expect(leitura()).toEqual(["Hotel Maré", "Falhou, há 6 min"]);
    fireEvent.pointerLeave(area());
    expect(leitura()).toEqual(["5", "conversas"]);
  });
  it("com o dado mudando, a leitura acompanha o mesmo item, e some se ele sair", () => {
    const { rerender } = render(<Mosaico />);
    fireEvent.pointerOver(celulas()[2]!, { pointerType: "mouse" });
    rerender(<Mosaico items={itens.map(i => i.id === "c" ? { ...i, status: "falhou" } : i)} />);
    expect(leitura()).toEqual(["Rede Pão", "Falhou"]);
    rerender(<Mosaico items={itens.filter(i => i.id !== "c")} />);
    expect(leitura()).toEqual(["4", "conversas"]);
    expect(celulas()).toHaveLength(5);
    expect(celulas()[2]).toHaveAttribute("data-vaga");
  });
  it("a legenda filtra, de novo solta, e avisa", () => {
    const mudou = vi.fn();
    render(<Mosaico onFilterChange={mudou} />);
    fireEvent.click(legenda("Falhou"));
    expect(legenda("Falhou")).toHaveAttribute("aria-pressed", "true");
    expect(leitura()).toEqual(["1", "Falhou, de 5 conversas"]);
    fireEvent.click(legenda("Falhou"));
    expect(leitura()).toEqual(["5", "conversas"]);
    expect(mudou.mock.calls).toEqual([["falhou"], [null]]);
  });
  it("controlada, só muda quando quem usa muda", () => {
    const mudou = vi.fn();
    render(<Mosaico filter="ia" onFilterChange={mudou} />);
    fireEvent.click(legenda("Falhou"));
    expect(mudou).toHaveBeenCalledWith("falhou");
    expect(legenda("Com a IA")).toHaveAttribute("aria-pressed", "true");
  });
  it("setas andam, param nas pontas e anunciam; Esc volta ao total", () => {
    render(<Mosaico />);
    teclar("ArrowRight");
    expect(leitura()[0]).toBe("Padaria Aurora");
    teclar("ArrowRight");
    expect(within(screen.getByTestId("g")).getByText("Hotel Maré, Falhou")).toBeInTheDocument();
    teclar("End", "ArrowRight");
    expect(leitura()[0]).toBe("Óticas Lume");
    teclar("Escape");
    expect(leitura()[0]).toBe("5");
  });
  it("com filtro, as setas só passam por quem está nele; sobre vaga, pulam", () => {
    const { rerender } = render(<Mosaico defaultFilter="ia" />);
    teclar("ArrowRight", "ArrowRight");
    expect(leitura()[0]).toBe("Rede Pão");
    rerender(<Mosaico defaultFilter="ia" items={itens.filter(i => i.id !== "a")} />);
    teclar("Home");
    expect(leitura()[0]).toBe("Rede Pão");
  });
  it("clique e Enter abrem; no toque, o primeiro lê e o segundo abre", () => {
    const abrir = vi.fn();
    render(<Mosaico onItemSelect={abrir} />);
    fireEvent.click(celulas()[1]!);
    expect(abrir).toHaveBeenLastCalledWith(itens[1]);
    teclar("Home", "Enter");
    expect(abrir).toHaveBeenLastCalledWith(itens[0]);
    abrir.mockClear();
    const tocar = (i: number) => { fireEvent.pointerDown(celulas()[i]!, { pointerType: "touch" }); fireEvent.pointerLeave(area(), { pointerType: "touch" }); fireEvent.click(celulas()[i]!); };
    tocar(3);
    expect(abrir).not.toHaveBeenCalled();
    expect(leitura()[0]).toBe("Clínica Sol");
    tocar(3);
    expect(abrir).toHaveBeenCalledWith(itens[3]);
  });
  it("Enter em um botão da legenda é dele, e não abre item", () => {
    const abrir = vi.fn();
    render(<Mosaico onItemSelect={abrir} />);
    fireEvent.keyDown(legenda("Falhou"), { key: "ArrowRight" });
    expect(leitura()[0]).toBe("5");
  });
  it("em tabela, cada item é uma linha com botão, só do filtro", () => {
    const abrir = vi.fn();
    render(<Mosaico defaultFilter="falhou" onItemSelect={abrir} describe={() => "há 2 min"} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    const linhas = screen.getAllByRole("row");
    expect(linhas.map(l => l.textContent)).toEqual(["ItemSituaçãoDetalhe", "Hotel MaréFalhouhá 2 min"]);
    fireEvent.click(within(linhas[1]!).getByRole("button", { name: "Hotel Maré" }));
    expect(abrir).toHaveBeenCalledWith(itens[1]);
  });
  it("sem itens, diz que está vazio; situação que não existe não derruba a tela", () => {
    const { rerender } = render(<Mosaico items={[]} />);
    expect(screen.getAllByText("Nada em andamento").length).toBeGreaterThan(0);
    rerender(<Mosaico items={[{ id: "z", label: "Sem par", status: "outra" }]} />);
    fireEvent.pointerOver(celulas()[0]!, { pointerType: "mouse" });
    expect(leitura()).toEqual(["Sem par", "outra"]);
  });
  it("uma mudança refaz só o bloco dela", () => {
    const muitos = Array.from({ length: 500 }, (_, i): StatusGridItem => ({ id: `i${i}`, label: `Item ${i}`, status: "ia" }));
    const { rerender } = render(<Mosaico items={muitos} />), antes = celulas();
    rerender(<Mosaico items={muitos.with(3, { ...muitos[3]!, status: "falhou" })} />);
    expect(celulas()).toHaveLength(500);
    expect(celulas().every((c, i) => c === antes[i])).toBe(true);
    expect(celulas()[3]).toHaveAttribute("data-marca", "outline");
  });
});
