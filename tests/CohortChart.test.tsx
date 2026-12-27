import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CohortChart, type Cohort, type CohortChartProps } from "../src";
import { faixa, medias, tom } from "../src/componentes/cohort-chart/calculo";
import { provarContrato } from "./apoio-contrato";

const turmas: Cohort[] = [
  { label: "jan", size: 100, values: [100, 80, 60, 50], partial: true },
  { label: "fev", size: 300, values: [300, 180, 150] },
  { label: "mar", size: 0, values: [0, 0] },
  { label: "abr", size: 50, values: [50] },
];
const montar = (props: Partial<CohortChartProps> = {}) => render(<CohortChart label="Retenção" cohorts={turmas} {...props} />);
const area = () => screen.getAllByRole("group", { name: "Retenção" })[0]!;
const tecla = (key: string, mais = {}) => fireEvent.keyDown(area(), { key, ...mais });
let passo = 0;
const apontar = (el: Element) => fireEvent(el, new MouseEvent("pointermove", { bubbles: true, clientX: ++passo }));
const linha = (nome: RegExp) => within(screen.getByRole("table", { name: "Retenção" })).getByRole("row", { name: nome });

provarContrato("CohortChart", extras => <CohortChart label="Retenção" cohorts={turmas} {...extras} />,
  ["header", "title", "value", "detail", "actions", "plot", "legend", "views", "cohort", "cell", "average"]);

describe("contas", () => {
  it("a média pesa o tamanho da turma, e deixa de fora turma vazia e período em andamento", () => {
    const m = medias(turmas);
    // (80 + 180) / (100 + 300), e não a média de 80% e 60%.
    expect(m[1]).toEqual({ taxa: 0.65, turmas: 2 });
    expect(m[2]).toEqual({ taxa: 210 / 400, turmas: 2 });
    // Só a turma de janeiro chegou aqui, e o mês dela não acabou.
    expect(m[3]).toEqual({ taxa: null, turmas: 0 });
  });
  it("valor que falta não conta nem no peso", () => {
    expect(medias([{ label: "a", size: 100, values: [100, null] }, { label: "b", size: 10, values: [10, 5] }])[1]).toEqual({ taxa: 0.5, turmas: 1 });
  });
  it("a escala vai do menor ao maior, passa de 100%, e tudo igual não divide por zero", () => {
    expect(faixa([{ label: "a", size: 10, values: [10, 13, 7] }])).toEqual([0.7, 1.3]);
    expect(tom(["#000", "#fff"], 0.5, [0.5, 0.5])).toBe("color-mix(in oklab, #fff 100%, #000)");
    expect(tom(["red", "lime", "blue"], 0.75, [0, 1])).toBe("color-mix(in oklab, blue 50%, lime)");
    expect(tom(["red", "blue"], 9, [0, 1])).toBe("color-mix(in oklab, blue 100%, red)");
  });
});

describe("grade", () => {
  it("é uma tabela de verdade: turma, tamanho, idades e média; o futuro fica vazio", () => {
    montar();
    expect(screen.getAllByRole("columnheader").map(c => c.textContent)).toEqual(["Turma Clientes", "0entrada", "1mês 1", "2mês 2", "3mês 3"]);
    expect(within(linha(/^Média/)).getAllByRole("cell").map(c => c.textContent)).toEqual(["100%", "65%", "53%", "–"]);
    expect(linha(/^fev/)).toHaveTextContent(/^fev 300100%60%50%$/);
    expect(within(linha(/^abr/)).getAllByRole("cell").map(c => c.textContent)).toEqual(["100%", ""]);
  });
  it("turma sem cliente não vira 0% nem NaN", () => {
    montar();
    expect(linha(/^mar/)).toHaveTextContent(/^mar 0––$/);
  });
  it("o período em andamento é dito em texto, e a legenda explica o desenho", () => {
    montar();
    expect(within(linha(/^jan/)).getAllByRole("cell").at(-1)).toHaveTextContent("50%, período em andamento");
    expect(document.querySelectorAll("td[data-partial]")).toHaveLength(1);
    expect(screen.getByText("Período em andamento")).toBeInTheDocument();
  });
  it("em valor absoluto, a célula mostra o número e a média continua em porcentagem", () => {
    montar({ mode: "absolute", formatValue: v => `R$ ${v}` });
    expect(linha(/^fev/)).toHaveTextContent(/^fev R\$ 300R\$ 300R\$ 180R\$ 150$/);
    expect(linha(/^Média/)).toHaveTextContent("65%");
  });
  it("receita que cresce passa de 100%", () => {
    montar({ cohorts: [{ label: "jan", size: 1000, values: [1000, 1280] }] });
    expect(linha(/^jan/)).toHaveTextContent("128%");
  });
  it("de 1 a 36 turmas; sem nenhuma, avisa", () => {
    const { rerender } = montar({ cohorts: Array.from({ length: 36 }, (_, i) => ({ label: `t${i}`, size: 10, values: Array.from({ length: 36 - i }, () => 5) })) });
    expect(document.querySelectorAll("td[data-j]")).toHaveLength(666 + 36);
    rerender(<CohortChart label="Retenção" cohorts={[]} />);
    expect(screen.getByText("Nada para mostrar neste período")).toBeInTheDocument();
  });
  it("renderCell troca o conteúdo e recebe a célula inteira", () => {
    montar({ renderCell: c => `${c.cohort.label}:${c.age}:${c.rate === null ? "x" : Math.round(c.rate * 100)}:${c.average === null ? "x" : Math.round(c.average * 100)}` });
    expect(screen.getByText("fev:1:60:65")).toBeInTheDocument();
    expect(screen.getByText("mar:1:x:65")).toBeInTheDocument();
  });
});

describe("leitura", () => {
  const detalhe = (texto: string) => expect(screen.getByText(texto)).toBeInTheDocument();
  it("parada, resume a média na idade a que metade das turmas chegou", () => {
    montar();
    detalhe("na média de 2 turmas, mês 2");
  });
  it("summaryAge escolhe a idade do resumo", () => {
    montar({ summaryAge: 1 });
    detalhe("na média de 2 turmas, mês 1");
  });
  it("apontar compara com a média da mesma idade e marca a turma e a idade", () => {
    montar();
    const celula = within(linha(/^jan/)).getAllByRole("cell")[1]!;
    apontar(celula);
    detalhe("jan, mês 1, 80 de 100, 15 pontos acima da média");
    expect(linha(/^jan/)).toHaveAttribute("data-ativo");
    expect(document.querySelectorAll("td[data-j='1'][data-ativo]")).toHaveLength(4);
    fireEvent.pointerLeave(area());
    expect(document.querySelector("[data-ativo]")).toBeNull();
  });
  it("turma vazia e período em andamento", () => {
    montar();
    apontar(within(linha(/^mar/)).getAllByRole("cell")[1]!);
    detalhe("mar, mês 1, sem dado");
    apontar(within(linha(/^jan/)).getAllByRole("cell")[3]!);
    detalhe("jan, mês 3, 50 de 100, período em andamento");
  });
  it("a diferença de menos de um ponto não some no arredondamento", () => {
    montar({ cohorts: [{ label: "a", size: 1000, values: [1000, 500] }, { label: "b", size: 1000, values: [1000, 506] }] });
    apontar(within(linha(/^a/)).getAllByRole("cell")[1]!);
    detalhe("a, mês 1, 500 de 1.000, 0,3 ponto abaixo da média");
    apontar(within(linha(/^a/)).getAllByRole("cell")[0]!);
    detalhe("a, entrada, 1.000 de 1.000, igual à média");
  });
});

describe("teclado", () => {
  const voz = () => document.querySelector("[aria-live]:not([role])");
  it("setas nas duas direções, sem cair em célula futura; Home, End e Esc", () => {
    montar();
    act(() => area().focus());
    tecla("ArrowRight");
    expect(voz()).toHaveTextContent("100%, jan, entrada");
    tecla("End");
    expect(voz()).toHaveTextContent("jan, mês 3");
    // Nenhuma outra turma chegou ao mês 3.
    tecla("ArrowDown");
    expect(voz()).toHaveTextContent("jan, mês 3");
    tecla("ArrowLeft"); tecla("ArrowDown");
    expect(voz()).toHaveTextContent("50%, fev, mês 2, 150 de 300, 3 pontos abaixo da média");
    tecla("ArrowRight");
    expect(voz()).toHaveTextContent("fev, mês 2");
    tecla("Home", { ctrlKey: true });
    expect(voz()).toHaveTextContent("jan, entrada");
    tecla("ArrowUp"); tecla("ArrowRight");
    expect(voz()).toHaveTextContent("65%, na média de 2 turmas, mês 1");
    tecla("End", { ctrlKey: true });
    expect(voz()).toHaveTextContent("abr, entrada");
    tecla("Escape");
    expect(document.querySelector("[data-ativo]")).toBeNull();
    expect(voz()).toHaveTextContent("");
  });
  it("turma ainda sem nenhum valor não derruba as setas nem uma seleção antiga", () => {
    montar({ cohorts: [{ label: "nova", size: 10, values: [] }, turmas[1]!], selected: { cohort: 0, age: 0 } });
    tecla("ArrowRight"); tecla("End");
    expect(document.querySelector("[data-ativo]")).toBeNull();
    tecla("ArrowDown");
    expect(document.querySelector("[data-ativo]")).toBeNull();
  });
  it("Enter e clique escolhem a célula; a média não é célula", () => {
    const onCellSelect = vi.fn();
    montar({ onCellSelect });
    act(() => area().focus());
    tecla("ArrowRight"); tecla("ArrowRight"); tecla("Enter");
    expect(onCellSelect).toHaveBeenLastCalledWith({ cohort: turmas[0], cohortIndex: 0, age: 1, value: 80, rate: 0.8, average: 0.65, partial: false });
    fireEvent.click(within(linha(/^fev/)).getAllByRole("cell")[2]!);
    expect(onCellSelect).toHaveBeenLastCalledWith(expect.objectContaining({ cohortIndex: 1, age: 2, value: 150 }));
    fireEvent.click(within(linha(/^Média/)).getAllByRole("cell")[1]!);
    expect(onCellSelect).toHaveBeenCalledTimes(2);
  });
  it("a célula escolhida fica marcada, e a leitura parada é a dela", () => {
    montar({ selected: { cohort: 1, age: 1 } });
    expect(within(linha(/^fev/)).getAllByRole("cell")[1]).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("fev, mês 1, 180 de 300, 5 pontos abaixo da média")).toBeInTheDocument();
  });
  it("o onKeyDown de fora é chamado e pode impedir o nosso", () => {
    montar({ onKeyDown: e => e.preventDefault() });
    tecla("ArrowRight");
    expect(document.querySelector("[data-ativo]")).toBeNull();
  });
  it("os dados encolhem com uma célula apontada: volta ao resumo", () => {
    const { rerender } = montar();
    tecla("End");
    rerender(<CohortChart label="Retenção" cohorts={[turmas[1]!]} />);
    expect(screen.getByText("na média de 1 turma, mês 2")).toBeInTheDocument();
  });
});

describe("curvas", () => {
  it("o botão troca, avisa, e cada turma com dado tem a sua linha", () => {
    const onViewChange = vi.fn();
    montar({ onViewChange });
    fireEvent.click(screen.getByRole("button", { name: "Curvas" }));
    expect(onViewChange).toHaveBeenCalledWith("curves");
    expect(screen.getByRole("button", { name: "Curvas" })).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelectorAll("path[data-turma]")).toHaveLength(2);
    // O trecho que não acabou é tracejado, e não só mais claro.
    expect(document.querySelectorAll("path[stroke-dasharray]")).toHaveLength(1);
  });
  it("para cima vai à turma que reteve mais na mesma idade, com a posição", () => {
    montar({ view: "curves" });
    act(() => area().focus());
    tecla("ArrowRight"); tecla("ArrowRight");
    const detalhe = (t: string) => expect(screen.getByText(t)).toBeInTheDocument();
    detalhe("jan, mês 1, 15 pontos acima da média, 1ª de 2 turmas");
    tecla("ArrowDown");
    detalhe("fev, mês 1, 5 pontos abaixo da média, 2ª de 2 turmas");
    tecla("ArrowUp");
    detalhe("jan, mês 1, 15 pontos acima da média, 1ª de 2 turmas");
  });
  it("controlada, só muda quando o dono muda", () => {
    montar({ view: "grid" });
    fireEvent.click(screen.getByRole("button", { name: "Curvas" }));
    expect(linha(/^fev/)).toBeInTheDocument();
  });
});

describe("tabela e textos", () => {
  it("a tabela traz porcentagem e valor juntos", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    expect(linha(/^fev/)).toHaveTextContent("fev300100% (300)60% (180)50% (150)");
    expect(linha(/^jan/)).toHaveTextContent("50% (50), período em andamento");
  });
  it("sem o botão, só uma das duas tabelas chega ao leitor de tela", () => {
    montar({ tableToggle: false });
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });
  it("textos e formatos se trocam", () => {
    montar({ labels: { size: "Contas", age: n => `sem. ${n}`, average: "Geral" }, formatPercent: v => v.toFixed(2) });
    expect(linha(/^Geral/)).toHaveTextContent("Geral1.000.65");
    expect(screen.getByRole("columnheader", { name: /Contas/ })).toBeInTheDocument();
  });
  it("carregando e erro", () => {
    montar({ status: "error", cohorts: [] });
    expect(screen.getAllByText("Não foi possível carregar os dados").length).toBeGreaterThan(0);
  });
});
