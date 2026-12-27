import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ForecastChart, type ForecastChartProps, type ForecastPoint } from "../src/componentes/forecast-chart/forecast-chart";
import { trechos } from "../src/componentes/forecast-chart/geometria";
import { provarContrato } from "./apoio-contrato";

const meses = ["2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03"];
const dados: ForecastPoint[] = [
  { date: "2026-10", value: 168 }, { date: "2026-11", value: 182 }, { date: "2026-12", value: 190 },
  { date: "2027-01", forecast: 195, ranges: [[193, 197], [191, 199]] },
  { date: "2027-02", forecast: 203, ranges: [[199, 207], [195, 211]] },
  { date: "2027-03", forecast: 209, ranges: [[202, 216], [196, 222]] },
];
const uma = dados.map(d => ({ ...d, ranges: d.ranges?.slice(1) }));
const raiz = () => screen.getByTestId("g");
const abrir = (props: Partial<ForecastChartProps> = {}) => render(<ForecastChart data-testid="g" label="Clientes" data={uma} {...props} />);
const area = () => screen.getByRole("group", { name: "Clientes" });
/** Sem o rastro do desenho anterior, que está saindo. */
const linhas = (nome: string) => [...raiz().querySelectorAll<SVGPathElement>(`[data-linha="${nome}"]`)].filter(p => !p.closest("[data-saindo]"));
const d = (nome: string) => linhas(nome).map(p => p.getAttribute("d")).join("");
const valor = () => raiz().querySelector("[data-texto]")!.textContent;
const tecla = (key: string) => { act(() => area().focus()); fireEvent.keyDown(area(), { key }); return screen.getByRole("status").textContent; };
/** Os números y de um caminho. */
const ys = (caminho: string) => [...caminho.matchAll(/,(-?[\d.]+)/g)].map(m => Number(m[1]));

provarContrato("ForecastChart", extras => <ForecastChart label="Clientes" data={uma} target={200} {...extras} />, ["header", "title", "value", "detail", "actions", "plot", "legend"]);

describe("trechos", () => {
  it("a falta de dado interrompe a linha, e zero é dado", () => {
    const v = [1, 0, null, null, 4, null, 6];
    expect(trechos(v.length, i => v[i]!)).toEqual([[[0, 1], [1, 0]], [[4, 4]], [[6, 6]]]);
    expect(trechos(0, () => 1)).toEqual([]);
  });
});

describe("leitura", () => {
  it("parado, mostra o último realizado e a variação", () => {
    abrir();
    expect(valor()).toBe("190");
    expect(screen.getByText("Em dez de 2026, +4,4% sobre nov")).toBeInTheDocument();
  });
  it("no futuro, diz que é previsão e qual é a faixa", () => {
    abrir();
    expect(tecla("End")).toBe("209, Previsão para mar de 2027, entre 196 e 222");
  });
  it("com duas faixas, cada uma com seu nome", () => {
    abrir({ data: dados, rangeLabels: ["50%", "90%"] });
    expect(tecla("End")).toBe("209, Previsão para mar de 2027, 50% entre 202 e 216, 90% entre 196 e 222");
  });
  it("meta, período anterior e o que estava previsto entram na mesma leitura", () => {
    abrir({ target: 200, data: uma.map((p, i) => ({ ...p, previous: 100 + i, ...(i === 1 && { forecast: 175 }) })) });
    act(() => area().focus());
    fireEvent.keyDown(area(), { key: "Home" });
    fireEvent.keyDown(area(), { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("182, Em nov de 2026, +8,3% sobre out · Previsão 175 · Meta 200 · Período anterior 101");
  });
  it("sem dado no período, diz isso, e a variação não pula a lacuna", () => {
    abrir({ data: [{ date: "2026-10", value: 5 }, { date: "2026-11", value: null }, { date: "2026-12", value: 7 }] });
    expect(screen.getByText("Em dez de 2026")).toBeInTheDocument();
    fireEvent.keyDown(area(), { key: "Home" });
    fireEvent.keyDown(area(), { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("–, Sem dado em nov de 2026");
  });
  it("não compara com zero nem com valor negativo, que dariam porcentagem sem sentido", () => {
    abrir({ data: [{ date: "2026-10", value: -5 }, { date: "2026-11", value: 5 }] });
    expect(screen.getByText("Em nov de 2026")).toBeInTheDocument();
  });
  it("formatos e textos por propriedade", () => {
    abrir({ formatValue: (v, onde) => (onde === "axis" ? `${v}k` : `R$ ${v} mil`), formatDate: (t, onde) => (onde === "axis" ? t.slice(5) : t), labels: { forecastAt: (data, faixas) => `Estimativa de ${data}: ${faixas[0]!.low} a ${faixas[0]!.high}`, forecast: "Estimativa" } });
    expect(valor()).toBe("R$ 190 mil");
    expect(raiz()).toHaveTextContent("200k");
    expect(raiz()).toHaveTextContent("12");
    expect(tecla("End")).toBe("R$ 209 mil, Estimativa de 2027-03: R$ 196 mil a R$ 222 mil");
  });
  it("a leitura volta quando a série encolhe com um ponto ativo", () => {
    const { rerender } = abrir();
    tecla("End");
    rerender(<ForecastChart data-testid="g" label="Clientes" data={uma.slice(0, 2)} />);
    expect(valor()).toBe("182");
  });
  it("today escolhe o ponto em destaque", () => {
    abrir({ today: "2026-11" });
    expect(valor()).toBe("182");
  });
});

describe("datas do eixo", () => {
  const eixo = () => [...raiz().querySelectorAll("[data-eixo=x]")].map(t => t.textContent);
  it("mês, dia e hora em português; ano só quando os meses se repetem; outro texto fica como veio", () => {
    const { rerender } = abrir();
    expect(eixo()).toEqual(["out", "nov", "dez", "jan", "fev", "mar"]);
    const com = (datas: string[]) => rerender(<ForecastChart data-testid="g" label="Clientes" data={datas.map(date => ({ date, value: 1 }))} />);
    com(["2026-12-30", "2026-12-31"]); expect(eixo()).toEqual(["30 dez", "31 dez"]);
    com(["2026-12-30T09:00", "2026-12-30T10:30"]); expect(eixo()).toEqual(["09:00", "10:30"]);
    com(["2026-12-01"]); expect(eixo()).toEqual(["1 dez"]);
    com(["Semana 1", "Semana 2"]); expect(eixo()).toEqual(["Semana 1", "Semana 2"]);
    com(Array.from({ length: 24 }, (_, i) => `${2025 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, "0")}-01`));
    expect(eixo()[0]).toBe("jan 25");
  });
});

describe("desenho", () => {
  it("realizado, previsão e faixa são linhas distintas, e a previsão parte do último realizado", () => {
    abrir({ data: dados });
    expect(linhas("realizado")).toHaveLength(1);
    expect(linhas("faixa")).toHaveLength(2);
    const fim = d("realizado").match(/[\d.]+,[\d.]+$/)![0];
    expect(d("previsao").startsWith(`M${fim}`)).toBe(true);
  });
  it("lacuna corta a linha, e ponto sozinho continua à vista", () => {
    abrir({ data: [{ date: "a", value: 1 }, { date: "b", value: 2 }, { date: "c", value: null }, { date: "d", value: 3 }] });
    expect(d("realizado").match(/M/g)).toHaveLength(2);
    expect(d("realizado")).toMatch(/M[\d.]+,[\d.]+m-2,0a2,2/);
  });
  it("entre o realizado e uma previsão que não é a do período seguinte, não inventa ligação", () => {
    abrir({ data: [{ date: "a", value: 1 }, { date: "b" }, { date: "c", forecast: 3 }, { date: "d", forecast: 4 }] });
    expect(d("previsao").match(/M/g)).toHaveLength(1);
    expect(d("previsao")).not.toContain(d("realizado").slice(1, -2));
  });
  it("com valor negativo, a área parte do zero", () => {
    abrir({ data: [{ date: "a", value: -10 }, { date: "b", value: 20 }] });
    const zero = Number(raiz().querySelector("[data-zero]")!.getAttribute("d")!.match(/,([\d.]+)/)![1]);
    const area = d("area");
    expect(zero).toBeGreaterThan(Math.min(...ys(area)));
    expect(zero).toBeLessThan(Math.max(...ys(area)));
    expect(ys(area).slice(-2)).toEqual([zero, zero]);
  });
  it("um ponto só, tudo igual, tudo nulo, vazio e número inválido não quebram", () => {
    const { rerender } = abrir({ data: [{ date: "2026-12", value: 5 }] });
    const trocar = (data: ForecastPoint[]) => rerender(<ForecastChart data-testid="g" label="Clientes" data={data} target={undefined} />);
    expect(raiz().innerHTML).not.toMatch(/NaN|Infinity/);
    expect(valor()).toBe("5");
    trocar(meses.map(date => ({ date, value: 0 }))); expect(raiz().innerHTML).not.toMatch(/NaN|Infinity/);
    trocar([{ date: "a", value: Number.NaN }, { date: "b", value: 3 }, { date: "c", value: Infinity }]); expect(raiz().innerHTML).not.toMatch(/NaN|Infinity/);
    trocar([{ date: "a", forecast: 3, ranges: [[2, 4]] }]); expect(raiz().innerHTML).not.toMatch(/NaN|Infinity/); expect(screen.getByText("Previsão para a, entre 2 e 4")).toBeInTheDocument();
    trocar(meses.map(date => ({ date, value: null }))); expect(screen.getByText("Nada para mostrar neste período")).toBeInTheDocument();
    trocar([]); expect(screen.getByText("Nada para mostrar neste período")).toBeInTheDocument();
  });
  it("atualizando sem nenhum dado ainda, espera em vez de desenhar o vazio", () => {
    abrir({ data: [{ date: "2026-12" }], status: "refreshing" });
    expect(raiz().dataset.status).toBe("loading");
    expect(raiz().innerHTML).not.toMatch(/NaN|Infinity/);
  });
  it("a curva suave não passa do maior nem do menor valor; a reta só usa retas", () => {
    const data = [0, 0, 100, 100, 0].map((value, i) => ({ date: `d${i}`, value }));
    const { rerender } = abrir({ data });
    expect(d("realizado")).toContain("C");
    const [topo, base] = [Math.min(...ys(d("realizado"))), Math.max(...ys(d("realizado")))];
    rerender(<ForecastChart data-testid="g" label="Clientes" data={data} curve="linear" />);
    expect(d("realizado")).not.toContain("C");
    expect([Math.min(...ys(d("realizado"))), Math.max(...ys(d("realizado")))]).toEqual([topo, base]);
  });
  it("faixa e grade desligam, e a leitura continua dizendo a faixa", () => {
    abrir({ showRanges: false, showGrid: false });
    expect(linhas("faixa")).toHaveLength(0);
    expect(linhas("grade")).toHaveLength(0);
    expect(tecla("End")).toContain("entre 196 e 222");
  });
  it("meta fixa ou por período, período anterior, legenda e cores", () => {
    const { rerender } = abrir({ colors: ["red", "green", "blue", "gray"] });
    expect(raiz().querySelector("ul")).toBeNull();
    const svg = () => raiz().querySelector("[data-linha]")!.closest("svg")!.style;
    expect(svg().getPropertyValue("--_real")).toBe("red");
    expect(svg().getPropertyValue("--_meta")).toBe("blue");
    rerender(<ForecastChart data-testid="g" label="Clientes" data={uma} target={200} />);
    expect(linhas("meta")).toHaveLength(1);
    expect(within(raiz().querySelector("ul")!).getAllByRole("listitem").map(l => l.textContent)).toEqual(["Realizado", "Previsão", "Meta"]);
    rerender(<ForecastChart data-testid="g" label="Clientes" data={uma.map((p, i) => ({ ...p, previous: 100, target: i === 2 ? null : 150 }))} />);
    expect(d("meta").match(/M/g)).toHaveLength(2);
    expect(linhas("anterior")).toHaveLength(1);
  });
  it("includeZero leva o eixo até o zero", () => {
    const { rerender } = abrir();
    const y = () => [...raiz().querySelectorAll("[data-eixo=y]")].map(t => t.textContent);
    expect(y()).not.toContain("0");
    rerender(<ForecastChart data-testid="g" label="Clientes" data={uma} includeZero />);
    expect(y()).toContain("0");
  });
});

describe("previsão que muda", () => {
  const fantasmas = () => raiz().querySelectorAll("[data-saindo]").length;
  it("ao recalcular, a anterior sai aos poucos; o realizado não pisca", () => {
    const { rerender } = abrir();
    expect(fantasmas()).toBe(0);
    rerender(<ForecastChart data-testid="g" label="Clientes" data={uma.map(p => (p.forecast ? { ...p, forecast: p.forecast - 3 } : p))} />);
    expect(fantasmas()).toBe(1);
    expect(raiz().querySelector("[data-saindo] [data-linha=realizado]")).toBeNull();
  });
  it("ao chegar aos poucos, o que já estava não pisca", () => {
    const ate = (n: number) => uma.map((p, i) => (i < n ? p : { date: p.date }));
    const { rerender } = abrir({ target: 240, data: ate(4) });
    rerender(<ForecastChart data-testid="g" label="Clientes" target={240} data={ate(5)} />);
    expect(ys(d("previsao")).length).toBeGreaterThan(3);
    expect(fantasmas()).toBe(0);
  });
});

it("os mesmos números em tabela, com a previsão em coluna própria", () => {
  abrir({ data: dados, rangeLabels: ["50%", "90%"], target: 200 });
  fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
  expect(screen.getAllByRole("columnheader").map(c => c.textContent)).toEqual(["Período", "Realizado", "Previsão", "50%", "90%", "Meta"]);
  const [, primeira] = screen.getAllByRole("row"), ultima = screen.getAllByRole("row").at(-1)!;
  expect([...primeira!.children].map(c => c.textContent)).toEqual(["out de 2026", "168", "–", "–", "–", "200"]);
  expect([...ultima.children].map(c => c.textContent)).toEqual(["mar de 2027", "–", "209", "202 a 216", "196 a 222", "200"]);
});

it("2.000 pontos: linhas retas, poucos textos no eixo, e a tabela só é montada quando aparece", () => {
  let chamadas = 0;
  const data = Array.from({ length: 2000 }, (_, i): ForecastPoint => ({ date: `p${i}`, ...(i < 1500 ? { value: Math.sin(i) * 50 } : { forecast: i, ranges: [[i - 9, i + 9]] }) }));
  const formatValue = (v: number) => { chamadas++; return String(Math.round(v)); };
  abrir({ data, formatValue });
  expect(d("realizado").match(/L/g)).toHaveLength(1499);
  expect(raiz().querySelectorAll("text").length).toBeLessThan(30);
  expect(chamadas).toBeLessThan(300);
  const caminho = linhas("realizado")[0];
  tecla("End");
  expect(linhas("realizado")[0]).toBe(caminho);
});
