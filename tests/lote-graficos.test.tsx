import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ActivityHeatmap, BarChart, BrushChart, DonutChart, LineChart, Ridgeline, SlopeChart, Sparkline, Streamgraph, Treemap, WaffleChart } from "../src";
import { ajeitar, datasDoEixo, DIA } from "../src/componentes/brush-chart/janela";
import { quantil } from "../src/componentes/ridgeline/densidade";
import { empilhar } from "../src/componentes/streamgraph/empilhar";
import { repartir } from "../src/componentes/treemap/blocos";

const tecla = (el: Element, ...teclas: string[]) => { for (const key of teclas) fireEvent.keyDown(el, { key }); };
const linha = (nome: string) => screen.getByRole("row", { name: new RegExp(`^${nome}`) });
const aviso = () => [...document.querySelectorAll("p[aria-live]")].map(p => p.textContent).join("");

describe("contas dos gráficos", () => {
  it("os blocos do treemap cobrem a caixa toda, na proporção dos valores", () => {
    const blocos = repartir([6, 6, 4, 3, 2, 2, 1], { x: 0, y: 0, w: 600, h: 400 });
    blocos.forEach((b, i) => expect(b.w * b.h).toBeCloseTo((240_000 * [6, 6, 4, 3, 2, 2, 1][i]!) / 24, 3));
    expect(Math.max(...blocos.map(b => b.x + b.w))).toBeCloseTo(600);
    expect(Math.max(...blocos.map(b => Math.max(b.w / b.h, b.h / b.w)))).toBeLessThan(3);
  });
  it("as camadas do fluxo se encostam, e com `zero` partem do chão", () => {
    const series = [[1, 2, 3], [4, 4, 4], [2, 1, 0]], camadas = empilhar(series, "wiggle");
    camadas.forEach((c, k) => { expect(c.ate.map((v, p) => v - c.de[p]!)).toEqual(series[c.i]!.map(v => expect.closeTo(v))); if (k) expect(c.de).toEqual(camadas[k - 1]!.ate); });
    expect(empilhar(series, "zero")[0]).toEqual({ i: 0, de: [0, 0, 0], ate: [1, 2, 3] });
  });
  it("quartis entre dois valores", () => { expect([0.25, 0.5, 0.75].map(q => quantil([5, 6, 8, 9], q))).toEqual([5.75, 7, 8.25]); });
  it("a janela fica dentro dos dados e nunca menor que o mínimo", () => {
    expect(ajeitar([-5, 3], [0, 100], 10)).toEqual([0, 10]);
    expect(ajeitar([98, 99], [0, 100], 10, "b")).toEqual([89, 99]);
    expect(ajeitar([95, 125], [0, 100], 10, "tamanho")).toEqual([70, 100]);
  });
  it("o eixo de datas escolhe dias, meses ou anos conforme o espaço", () => {
    const de = Date.UTC(2026, 0, 1), eixo = (dias: number) => datasDoEixo([de, de + dias * DIA], 6);
    expect(eixo(5).map(d => new Date(d.t).getUTCDate())).toEqual([1, 2, 3, 4, 5, 6]);
    expect(eixo(120).map(d => d.tipo)).toEqual(["ano", "mes", "mes", "mes", "mes"]);
    for (const dias of [10, 45, 400, 4000]) expect(eixo(dias).length, String(dias)).toBeLessThanOrEqual(7);
  });
});

describe("leitura pelo teclado", () => {
  it("Sparkline e LineChart andam ponto a ponto e avisam; sem valor, a linha para", () => {
    const mudou = vi.fn();
    render(<><Sparkline label="C" data={[1, 2.5, 3]} labels={["a", "b", "c"]} /><LineChart label="L" unit="msgs" series={[{ key: "x", label: "Novas" }, { key: "y", label: "Lidas" }]} data={["s", "t", "u"].map((k, i) => ({ key: k, label: k, values: { x: i, y: i === 1 ? undefined : 9 } }))} onActiveChange={i => mudou(i)} /></>);
    const [spark, line] = screen.getAllByRole("slider");
    tecla(spark!, "ArrowLeft");
    expect(spark).toHaveAttribute("aria-valuetext", "b: 2,5");
    tecla(line!, "Home", "ArrowRight", "Escape");
    expect(mudou.mock.calls).toEqual([[0], [1], [null]]);
    expect(linha("t")).toHaveTextContent("t1 msgsSem dado");
  });
  it("SlopeChart segue a ordem do fim e diz quem trocou de lugar", () => {
    render(<SlopeChart label="S" startLabel="Nov" endLabel="Dez" data={[{ key: "s", label: "Suporte", start: 320, end: 410 }, { key: "v", label: "Vendas", start: 380, end: 260 }]} />);
    tecla(screen.getByRole("group"), "End");
    expect(aviso()).toBe("Vendas, Nov 380, Dez 260, −120, desceu 1, para a posição 2");
  });
  it("Treemap entra no grupo e volta a ele", () => {
    const foco = vi.fn();
    render(<Treemap label="R" onFocusChange={foco} data={{ id: "t", label: "Total", children: [{ id: "a", label: "Sul", children: [{ id: "a1", label: "PR", value: 30 }, { id: "a2", label: "SC", value: 10 }] }, { id: "b", label: "Norte", value: 60 }] }} />);
    const area = screen.getByRole("group");
    tecla(area, "End", "Enter");
    expect(aviso()).toBe("Sul, PR, 30, 75% de Sul");
    tecla(area, "Escape");
    expect(aviso()).toBe("Sul, 40, 40% de Total");
    expect(foco.mock.calls).toEqual([["a"], ["t"]]);
  });
  it("Ridgeline diz quanto fica abaixo do valor", () => {
    render(<Ridgeline label="T" unit="min" series={[{ id: "s", label: "Suporte", values: [2, 3, 3, 4, 5] }]} />);
    tecla(screen.getByRole("group"), "ArrowDown");
    expect(aviso()).toBe("Suporte: mediana 3min, metade central 3min a 4min, faixa 2min a 5min, 5 valores. 60% até 3min");
  });
  it("Streamgraph anda no tempo e entre camadas, e esconde pela legenda", () => {
    const mudou = vi.fn(), sumiu = vi.fn();
    render(<Streamgraph label="C" unit="msgs" series={[{ key: "w", label: "Whats" }, { key: "e", label: "E-mail" }]} data={["a", "b"].map((k, i) => ({ key: k, label: k, values: { w: 10 + i, e: 5 } }))} onActiveChange={(...a) => mudou(...a)} onHiddenSeriesChange={sumiu} />);
    tecla(screen.getByRole("group", { name: /Use as setas/ }), "Home", "ArrowUp");
    expect(mudou.mock.calls).toEqual([[0, null], [0, "w"]]);
    expect(aviso()).toBe("a. Whats 10 msgs, 2 camadas, 15 msgs no total");
    fireEvent.click(screen.getByRole("button", { name: "E-mail" }));
    expect(sumiu).toHaveBeenCalledWith(["e"]);
  });
});

describe("partes de um todo", () => {
  it("WaffleChart: a soma das células fecha, e o que existe tem ao menos uma", () => {
    render(<WaffleChart label="S" data={[{ key: "a", label: "Muitos", value: 9990 }, { key: "b", label: "Poucos", value: 9 }, { key: "c", label: "Raros", value: 1 }]} />);
    expect(["Muitos", "Poucos", "Raros"].map(n => within(linha(n)).getAllByRole("cell").at(-1)!.textContent)).toEqual(["98", "1", "1"]);
    expect(screen.getByRole("button", { name: /Raros/ })).toHaveTextContent("<1%");
  });
  it("WaffleChart: fora de controle, o destaque liga e desliga pela legenda", () => {
    const mudou = vi.fn();
    render(<WaffleChart label="S" onActiveChange={mudou} data={[{ key: "a", label: "A", value: 3 }, { key: "b", label: "B", value: 1 }]} />);
    const botao = screen.getByRole("button", { name: /^B/ });
    fireEvent.click(botao); expect(botao).toHaveAttribute("aria-pressed", "true"); fireEvent.click(botao);
    expect(mudou.mock.calls).toEqual([["b"], [null]]);
  });
  it("DonutChart: junta as pequenas, e esconder uma refaz a conta das outras", () => {
    render(<DonutChart label="C" data={[{ key: "w", label: "Whats", value: 600 }, { key: "e", label: "E-mail", value: 200 }, { key: "t", label: "Tel", value: 9 }, { key: "f", label: "Fax", value: 8 }]} />);
    expect(botaoDe("Outros")).toHaveAccessibleName("Outros, 17, 2%. Inclui Tel, Fax");
    fireEvent.click(botaoDe("Whats"));
    expect(botaoDe("E-mail")).toHaveAccessibleName("E-mail, 200, 92%");
    expect(botaoDe("Whats")).toHaveAttribute("aria-pressed", "false");
  });
  const botaoDe = (nome: string) => screen.getByRole("button", { name: new RegExp(`^${nome}`) });
});

describe("BarChart", () => {
  it("valor negativo desce da linha do zero", () => {
    const { container } = render(<BarChart label="Saldo" period="Semana" data={[{ key: "a", label: "Seg", value: 40 }, { key: "b", label: "Ter", value: -20 }]} />);
    const pontas = [...container.querySelectorAll("path")].map(p => p.getAttribute("d")!.match(/^M[\d.]+,([\d.]+)V([\d.]+)/)!.slice(1).map(Number));
    expect(pontas[0]![1]).toBeLessThan(pontas[0]![0]!);
    expect(pontas[1]![1]).toBeGreaterThan(pontas[1]![0]!);
  });
});

describe("ActivityHeatmap", () => {
  const days = [0, 1, 4, 5, 9, 16].map((count, i) => ({ date: `2026-03-0${i + 1}`, count }));
  it("os tons seguem os limites, com singular e plural certos", () => {
    render(<ActivityHeatmap label="C" period="2026" thresholds={[1, 5, 10]} days={days} />);
    expect(screen.getAllByRole("gridcell").map(c => c.dataset.level)).toEqual(["0", "1", "2", "2", "3", "4"]);
    expect(screen.getByRole("gridcell", { name: "Nenhuma contribuição, domingo, 1 de março de 2026" })).toBeInTheDocument();
    expect(screen.getAllByRole("button").map(b => b.getAttribute("aria-label"))).toEqual(["nenhuma contribuição", "1 contribuição", "2 a 5 contribuições", "6 a 10 contribuições", "11 ou mais contribuições"].map(t => `Destacar dias com ${t}`));
  });
  it("uma parada no Tab, as setas andam por dia e por semana, e Enter escolhe", () => {
    const escolheu = vi.fn();
    render(<ActivityHeatmap label="C" period="2026" days={[...days, { date: "2026-03-08", count: 1 }]} onSelectDate={escolheu} />);
    const dia = (n: number) => screen.getByRole("gridcell", { name: new RegExp(`, ${n} de março`) });
    expect(screen.getAllByRole("gridcell").filter(c => c.tabIndex === 0)).toEqual([dia(8)]);
    act(() => dia(8).focus());
    tecla(dia(8), "ArrowLeft"); expect(dia(1)).toHaveFocus();
    tecla(dia(1), "ArrowDown", "Enter"); expect(dia(2)).toHaveFocus();
    tecla(dia(2), "Enter"); expect(escolheu).toHaveBeenLastCalledWith("2026-03-02");
  });
});

describe("BrushChart", () => {
  it("as alças param no mínimo e nas pontas, a janela anda inteira e Esc volta a tudo", () => {
    const i0 = Date.UTC(2026, 0, 1), mudou = vi.fn();
    render(<BrushChart label="C" onRangeChange={r => mudou(r.map(t => (t - i0) / DIA))} data={Array.from({ length: 31 }, (_, i) => ({ date: i0 + i * DIA, value: i }))} />);
    const alca = (nome: string) => screen.getByRole("slider", { name: nome });
    tecla(alca("Início da janela"), "End"); expect(mudou).toHaveBeenLastCalledWith([23, 30]);
    tecla(alca("Janela de C"), "ArrowLeft"); expect(mudou).toHaveBeenLastCalledWith([22, 29]);
    tecla(alca("Janela de C"), "Home"); expect(mudou).toHaveBeenLastCalledWith([0, 7]);
    tecla(alca("Fim da janela"), "PageUp"); expect(mudou).toHaveBeenLastCalledWith([0, 17]);
    expect(screen.getAllByRole("row")).toHaveLength(1 + 18);
    tecla(alca("Fim da janela"), "Escape"); expect(mudou).toHaveBeenLastCalledWith([0, 30]);
  });
});
