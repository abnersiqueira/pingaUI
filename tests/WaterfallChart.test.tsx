import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WaterfallChart, type WaterfallChartProps, type WaterfallStep } from "../src";
import { eixo, somar } from "../src/componentes/waterfall-chart/contas";
import { provarContrato } from "./apoio-contrato";

const ano: WaterfallStep[] = [
  { id: "jan", label: "Jan", value: 48, total: true }, { id: "novos", label: "Novos", value: 21.4 }, { id: "aumentos", label: "Aumentos", value: 9.2 },
  { id: "reducoes", label: "Reduções", value: -4.1 }, { id: "saidas", label: "Saídas", value: -7.6 }, { id: "dez", label: "Dez", total: true },
];
const mil = (v: number) => `R$ ${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
const Receita = (props: Partial<WaterfallChartProps>) => <WaterfallChart label="Receita" steps={ano} formatValue={mil} data-testid="g" {...props} />;
const area = () => screen.getByRole("group", { name: "Receita" });
const parte = (id: string) => document.querySelector<HTMLElement>(`[data-parte="${id}"]`)!;
const barra = (id: string) => parte(id).querySelector<HTMLElement>("[data-sentido]")!;
const leitura = () => { const g = screen.getByTestId("g"); return [g.querySelector("[data-texto]")!.textContent, g.querySelector("h3 ~ p")!.textContent]; };
const teclar = (...teclas: string[]) => { act(() => area().focus()); for (const key of teclas) fireEvent.keyDown(area(), { key }); };
afterEach(() => vi.restoreAllMocks());

describe("contas da cascata", () => {
  it("cada parte começa onde a outra terminou, e o total sai da soma sem sobra de ponto flutuante", () => {
    expect(somar(ano).map(p => [p.de, p.ate])).toEqual([[0, 48], [48, 69.4], [69.4, 78.6], [78.6, 74.5], [74.5, 66.9], [0, 66.9]]);
    expect(somar([{ id: "a", label: "A", value: 0.1 }, { id: "b", label: "B", value: 0.2 }, { id: "t", label: "T", value: 0.3, total: true }])[2]).toMatchObject({ ate: 0.3, difere: false });
  });
  it("subtotal no meio não muda a soma; informado que não bate vale, e as próximas partem dele", () => {
    const p = somar([{ id: "a", label: "A", value: 10 }, { id: "s", label: "S", total: true }, { id: "b", label: "B", value: 5 }, { id: "t", label: "T", value: 20, total: true }, { id: "c", label: "C", value: 1 }]);
    expect(p[1]).toMatchObject({ de: 0, ate: 10, difere: false });
    expect(p[3]).toMatchObject({ ate: 20, soma: 15, difere: true });
    expect(p[4]).toMatchObject({ de: 20, ate: 21 });
  });
  it("valor que falta ou não é número não vira zero, nem estraga a soma", () => {
    const p = somar([{ id: "a", label: "A", value: 10 }, { id: "b", label: "B", value: null }, { id: "c", label: "C", value: NaN }, { id: "t", label: "T", total: true }]);
    expect(p.map(x => x.tipo)).toEqual(["increase", "missing", "missing", "total"]);
    expect(p[3]!.ate).toBe(10);
  });
  it("o eixo parte do zero e cobre o que passa por baixo dele", () => {
    expect(eixo(somar(ano))).toEqual({ de: 0, ate: 78.6, base: 0 });
    expect(eixo(somar([{ id: "a", label: "A", value: 5 }, { id: "b", label: "B", value: -12 }]))).toEqual({ de: -7, ate: 5, base: 0 });
    const vazio = eixo(somar([{ id: "a", label: "A", value: 0 }]));
    expect(vazio.ate).toBeGreaterThan(vazio.de);
  });
  it("auto só corta o eixo quando a mudança é pequena perto do valor, e nunca esconde uma barra", () => {
    const grande = somar([{ id: "a", label: "A", value: 1000, total: true }, { id: "b", label: "B", value: 12 }, { id: "c", label: "C", value: -5 }, { id: "t", label: "T", total: true }]);
    const e = eixo(grande, "auto");
    expect(e.base).toBeGreaterThan(900);
    expect(e.base).toBeLessThan(1000);
    expect(eixo(somar(ano), "auto").base).toBe(0);
    expect(eixo(grande, 5000).base).toBeLessThan(1000);
    expect(eixo(grande, 800).base).toBe(800);
    // Sem um total no começo a soma parte do zero, e o zero fica à vista.
    expect(eixo(somar([{ id: "a", label: "A", value: 1000 }, { id: "b", label: "B", value: 1 }]), "auto").base).toBe(0);
    const divida = eixo(somar([{ id: "a", label: "A", value: -1000, total: true }, { id: "b", label: "B", value: 12 }]), "auto");
    expect(divida.base).toBeLessThan(-900);
    expect(divida.base).toBeGreaterThan(-988);
  });
});

describe("WaterfallChart", () => {
  provarContrato("WaterfallChart", extras => <WaterfallChart label="Receita" steps={[{ id: "a", label: "A", value: 1000, total: true }, { id: "b", label: "B", value: 3 }]} baseline="auto" {...extras} />,
    ["header", "title", "value", "detail", "actions", "plot", "step", "bar", "name", "amount", "connector", "note"]);

  it("parado, diz quanto mudou do começo ao fim; `summary` troca a frase", () => {
    const { rerender } = render(<Receita />);
    expect(leitura()).toEqual(["+R$ 18,9 mil", "de R$ 48 mil para R$ 66,9 mil"]);
    rerender(<Receita summary={{ value: "+39%", detail: "no ano" }} />);
    expect(leitura()).toEqual(["+39%", "no ano"]);
    rerender(<Receita steps={ano.slice(1, 3)} />);
    expect(leitura()).toEqual(["R$ 30,6 mil", "Aumentos"]);
  });

  it("sinal, sentido e nome dizem o que subiu e o que caiu, sem depender da cor", () => {
    render(<Receita formatLabel={v => v.toLocaleString("pt-BR")} />);
    expect([...document.querySelectorAll("[data-parte]")].map(p => p.textContent)).toEqual(["Jan48", "Novos+21,4", "Aumentos+9,2", "Reduções−4,1", "Saídas−7,6", "Dez66,9"]);
    expect(barra("novos").dataset.sentido).toBe("up");
    expect(barra("saidas").dataset.sentido).toBe("down");
  });

  it("setas e ponteiro leem a parte no cabeçalho; sair volta ao todo", () => {
    render(<Receita steps={ano.map(p => p.id === "novos" ? { ...p, detail: "de 31 clientes" } : p)} />);
    teclar("ArrowRight", "ArrowRight");
    expect(screen.getByRole("status")).toHaveTextContent("+R$ 21,4 mil, Novos: de 31 clientes");
    fireEvent.pointerEnter(parte("saidas"));
    expect(leitura()).toEqual(["−R$ 7,6 mil", "Saídas: de R$ 74,5 mil para R$ 66,9 mil"]);
    fireEvent.pointerLeave(area());
    expect(leitura()[0]).toBe("+R$ 18,9 mil");
  });

  it("clique e Enter escolhem e soltam; a escolha fica na leitura e é dita", () => {
    const aoEscolher = vi.fn();
    render(<Receita onSelectedChange={aoEscolher} />);
    fireEvent.click(parte("novos"));
    fireEvent.pointerLeave(area());
    expect(aoEscolher).toHaveBeenLastCalledWith("novos");
    expect(leitura()[0]).toBe("+R$ 21,4 mil");
    expect(parte("novos").dataset.escolhida).toBe("");
    // As setas partem da escolhida.
    teclar("ArrowRight", "Enter");
    expect(aoEscolher).toHaveBeenLastCalledWith("aumentos");
    expect(screen.getByRole("status")).toHaveTextContent("escolhida");
    teclar(" ");
    expect(aoEscolher).toHaveBeenLastCalledWith(null);
  });

  it("Esc solta primeiro a leitura, depois a escolha, e não fecha a janela de fora enquanto isso", () => {
    const fora = vi.fn();
    render(<div onKeyDown={e => { if (e.key === "Escape") fora(); }}><Receita defaultSelectedId="novos" /></div>);
    teclar("ArrowRight", "Escape");
    expect(leitura()[0]).toBe("+R$ 21,4 mil");
    teclar("Escape");
    expect(leitura()[0]).toBe("+R$ 18,9 mil");
    expect(fora).not.toHaveBeenCalled();
    teclar("Escape");
    expect(fora).toHaveBeenCalledOnce();
  });

  it("controlado, só muda quando o sistema manda; escolha que saiu dos dados não quebra", () => {
    const { rerender } = render(<Receita selectedId="novos" />);
    fireEvent.click(parte("saidas"));
    fireEvent.pointerLeave(area());
    expect(leitura()[0]).toBe("+R$ 21,4 mil");
    rerender(<Receita selectedId="sumiu" />);
    expect(leitura()[0]).toBe("+R$ 18,9 mil");
  });

  it("Enter nos botões do cabeçalho não escolhe parte, e a tecla de quem usa continua valendo", () => {
    const aoEscolher = vi.fn(), aoTeclar = vi.fn();
    render(<Receita defaultSelectedId="novos" onSelectedChange={aoEscolher} onKeyDown={aoTeclar} onKeyDownCapture={aoTeclar} />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Ver em tabela" }), { key: "Enter" });
    expect(aoEscolher).not.toHaveBeenCalled();
    expect(aoTeclar).toHaveBeenCalledTimes(2);
  });

  it("deitado, as setas de cima e de baixo também andam", () => {
    render(<Receita orientation="horizontal" />);
    teclar("ArrowDown", "ArrowDown", "ArrowUp");
    expect(screen.getByRole("status")).toHaveTextContent("R$ 48 mil, Jan");
  });

  it("deita sozinho quando os nomes não cabem em pé", () => {
    const { rerender } = render(<Receita />);
    const deitado = () => document.querySelector("[data-parte]")!.parentElement!.dataset.deitado;
    expect(deitado()).toBeUndefined();
    const muitas = Array.from({ length: 24 }, (_, i) => ({ id: `${i}`, label: `Parte ${i + 1}`, value: i % 3 ? 4 : -2 }));
    rerender(<Receita steps={muitas} />);
    expect(deitado()).toBe("");
    rerender(<Receita steps={muitas} orientation="vertical" />);
    expect(deitado()).toBeUndefined();
    rerender(<Receita steps={[...ano, { id: "x", label: "Cancelamento por falta de pagamento depois de três avisos e duas ligações do financeiro para o responsável", value: -1 }]} />);
    expect(deitado()).toBe("");
  });

  it("total informado que não bate: mostra o informado e avisa uma vez, só em desenvolvimento", () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errado = () => ano.map(p => p.id === "dez" ? { ...p, value: 70 } : p);
    const { rerender } = render(<Receita steps={errado()} />);
    rerender(<Receita steps={errado()} />);
    expect(parte("dez")).toHaveTextContent("R$ 70 mil");
    expect(aviso).toHaveBeenCalledOnce();
    expect(aviso.mock.calls[0]![0]).toMatch(/Receita.*Dez.*70.*66\.9/);
    vi.stubEnv("NODE_ENV", "production");
    rerender(<Receita steps={ano.map(p => p.id === "dez" ? { ...p, value: 71 } : p)} />);
    vi.unstubAllEnvs();
    expect(aviso).toHaveBeenCalledOnce();
  });

  it("eixo cortado é dito na tela; no zero, não há aviso", () => {
    const { rerender } = render(<Receita />);
    expect(screen.queryByText(/eixo começa/)).toBeNull();
    rerender(<Receita baseline={30} />);
    expect(screen.getByText("O eixo começa em R$ 30 mil, não em zero")).toBeInTheDocument();
    expect(barra("jan").firstElementChild).toHaveAttribute("data-corte");
    expect(barra("novos").firstElementChild).not.toHaveAttribute("data-corte");
  });

  it("cores por ordem ou por parte, conectores que se desligam", () => {
    const { container, rerender } = render(<Receita colors={["green", "red"]} classNames={{ connector: "fio", bar: "barra" }} />);
    const cor = (id: string) => barra(id).querySelector<HTMLElement>(".barra")!.style.background;
    expect([cor("novos"), cor("saidas")]).toEqual(["green", "red"]);
    expect(container.querySelectorAll(".fio")).toHaveLength(5);
    rerender(<Receita connectors={false} steps={ano.map(p => ({ ...p, color: "gold" }))} classNames={{ connector: "fio", bar: "barra" }} />);
    expect(cor("jan")).toBe("gold");
    expect(container.querySelectorAll(".fio")).toHaveLength(0);
  });

  it("a tabela traz valor e acumulado, com o que falta dito por extenso", () => {
    render(<Receita steps={[...ano.slice(0, 2), { id: "f", label: "Ajustes", value: null }]} />);
    expect(parte("f")).toHaveTextContent("Ajustes–");
    fireEvent.pointerEnter(parte("f"));
    expect(leitura()).toEqual(["–", "Ajustes: sem valor"]);
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    expect(within(screen.getByRole("table")).getAllByRole("row").map(l => l.textContent)).toEqual(["ParteValorAcumulado", "JanR$ 48 milR$ 48 mil", "Novos+R$ 21,4 milR$ 69,4 mil", "Ajustes–R$ 69,4 mil"]);
  });

  it("sem partes, mostra vazio; textos em outra língua", () => {
    render(<Receita steps={[]} labels={{ empty: "Nothing yet" }} />);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(renderToString(<Receita steps={[]} />)).toContain("Nada para mostrar");
  });
});
