import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FunnelChart, type FunnelChartProps, type FunnelStage } from "../src/componentes/funnel-chart/funnel-chart";
import { provarContrato } from "./apoio-contrato";

const vendas: FunnelStage[] = [{ label: "Contatos", value: 4820 }, { label: "Qualificados", value: 2940 }, { label: "Propostas", value: 1510 }, { label: "Fechados", value: 684 }];
const montar = (props: Partial<FunnelChartProps> = {}) => {
  const tela = render(<FunnelChart label="Vendas" stages={vendas} data-testid="g" {...props} />), raiz = screen.getByTestId("g");
  const area = screen.queryByRole("group", { name: "Vendas" })!;
  return {
    ...tela, raiz, area, tecla: (key: string) => fireEvent.keyDown(area, { key }),
    leitura: () => raiz.querySelector("[data-texto]")!.textContent, detalhe: () => raiz.querySelector("h3 ~ p")!.textContent!,
    etapas: () => [...raiz.querySelectorAll<HTMLElement>("[data-etapa]")], trechos: () => [...raiz.querySelectorAll("[data-trecho] path")].map(p => p.getAttribute("d")!),
    funil: () => raiz.querySelector<HTMLElement>("[data-orientation]")!,
  };
};
/** Espessura do trecho onde ele começa. */
const espessura = (d: string, vertical = false) => { const p = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => Number(m[vertical ? 1 : 2])); return Math.abs(p[0]! - p.at(-1)!); };

provarContrato("FunnelChart", extras => <FunnelChart label="Vendas" stages={vendas.map(e => ({ ...e, previous: e.value }))} {...extras} />,
  ["header", "title", "value", "detail", "actions", "plot", "legend", "stage", "stageName", "stageValue", "rate", "loss", "shape", "previous"]);

describe("leitura", () => {
  it("parado, diz a taxa do começo ao fim e onde se perde mais, por escrito", () => {
    const t = montar();
    expect(t.leitura()).toBe("14,2%");
    expect(t.detalhe()).toBe("de Contatos até Fechados. Maior perda: 1.880 de Contatos para Qualificados");
    expect(t.etapas().map(e => e.textContent)).toEqual(["Contatos4.820", "Qualificados2.94061,0%Maior perda", "Propostas1.51051,4%", "Fechados68445,3%"]);
  });
  it("a maior perda pode ser pela taxa, e não pela quantidade", () => {
    const t = montar({ lossBy: "rate" });
    expect(t.detalhe()).toContain("Maior perda: 54,7% de Propostas para Fechados");
    expect(t.etapas()[3]).toHaveTextContent("Maior perda");
  });
  it("na etapa: a taxa sobre a anterior, quantos saíram e quanto resta do início", () => {
    const t = montar();
    act(() => t.area.focus());
    t.tecla("ArrowRight");
    expect(t.leitura()).toBe("4.820");
    t.tecla("ArrowRight"); t.tecla("ArrowRight");
    expect(t.leitura()).toBe("51,4%");
    expect(t.detalhe()).toBe("de Qualificados para Propostas, 1.430 saíram. 31,3% do início");
    expect(screen.getByRole("status")).toHaveTextContent("51,4%, de Qualificados para Propostas, 1.430 saíram");
    t.tecla("Escape");
    expect(t.leitura()).toBe("14,2%");
  });
  it("com outro período: antes e agora na leitura, na tabela e no contorno", () => {
    const antes = [4000, 2600, 1200, 480], t = montar({ stages: vendas.map((e, i) => ({ ...e, previous: antes[i] })) });
    expect(t.detalhe()).toContain("de Contatos até Fechados, antes 12,0%.");
    t.tecla("ArrowRight");
    expect(t.detalhe()).toContain("antes 4.000");
    t.tecla("ArrowRight");
    // "antes" fala da taxa entre as duas etapas: não pode vir colado na taxa do início.
    expect(t.detalhe()).toBe("de Contatos para Qualificados, antes 65,0%, 1.880 saíram. 61,0% do início");
    expect(t.raiz.querySelectorAll("[data-previous]")).toHaveLength(1);
    expect(screen.getByText("Período anterior")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    expect(screen.getByRole("row", { name: "Contatos 4.820 – 100,0% 4.000" })).toBeInTheDocument();
  });
  it("arredondar não esconde quem saiu nem quem ficou", () => {
    const t = montar({ stages: [{ label: "A", value: 100_000 }, { label: "B", value: 99_990 }, { label: "C", value: 3 }] });
    expect(t.etapas()[1]).toHaveTextContent("99,9%");
    expect(t.etapas()[2]).toHaveTextContent("<0,1%");
  });
  it("textos e valores se trocam", () => {
    const t = montar({ formatValue: v => `${v} pessoas`, labels: { summary: () => "dos contatos viram venda", biggestLoss: "Onde mais sai gente" } });
    expect(t.detalhe()).toBe("dos contatos viram venda. Onde mais sai gente: 1880 pessoas de Contatos para Qualificados");
    expect(t.etapas()[0]).toHaveTextContent("4820 pessoas");
  });
});

describe("dado real", () => {
  it("etapa maior que a anterior: diz que cresceu, não passa da área e não conta como perda", () => {
    const t = montar({ stages: [{ label: "Visitas", value: 100 }, { label: "Cliques", value: 150 }, { label: "Pedidos", value: 90 }] });
    t.tecla("ArrowRight"); t.tecla("ArrowRight");
    expect(t.leitura()).toBe("150,0%");
    expect(t.detalhe()).toBe("de Visitas para Cliques, 50 a mais. 150,0% do início");
    const [a, b, c] = t.trechos().map(d => espessura(d));
    expect(b!).toBeLessThanOrEqual(200);
    expect(a! / b!).toBeCloseTo(100 / 150, 1);
    expect(c!).toBeLessThan(a!);
    expect(t.etapas()[2]).toHaveTextContent("Maior perda");
  });
  it("só cresce: não inventa uma perda", () => {
    const t = montar({ stages: [{ label: "A", value: 1 }, { label: "B", value: 2 }] });
    expect(t.raiz).not.toHaveTextContent("Maior perda");
    expect(t.detalhe()).toBe("de A até B");
  });
  it("etapa em zero: some do desenho, e a seguinte fica sem taxa", () => {
    const t = montar({ stages: [{ label: "A", value: 10 }, { label: "B", value: 0 }, { label: "C", value: 4 }] });
    expect(espessura(t.trechos()[1]!)).toBe(0);
    t.tecla("End");
    expect(t.leitura()).toBe("4");
    expect(t.detalhe()).toBe("C. B está em zero, não há taxa. 40,0% do início");
    expect(t.raiz.innerHTML).not.toMatch(/NaN|Infinity|∞/);
  });
  it("primeira etapa em zero, tudo zero e número inválido: sem taxa e sem NaN", () => {
    for (const valores of [[0, 5, 3], [0, 0, 0], [Number.NaN, -4, 2]]) {
      const t = montar({ stages: valores.map((value, i) => ({ label: `E${i}`, value })) });
      expect(t.leitura()).toBe("–");
      expect(t.detalhe()).toContain("E0 está em zero, não há taxa");
      expect(t.raiz.innerHTML).not.toMatch(/NaN|Infinity|∞/);
      t.unmount();
    }
  });
  it("nenhuma etapa é vazio; uma etapa mostra o valor", () => {
    const t = montar({ stages: [] });
    expect(screen.getByText("Nada para mostrar neste período")).toBeInTheDocument();
    t.rerender(<FunnelChart label="Vendas" stages={vendas.slice(0, 1)} data-testid="g" />);
    expect(t.leitura()).toBe("4.820");
  });
  it("a lista encolhe com a última etapa ativa", () => {
    const t = montar();
    t.tecla("End");
    t.rerender(<FunnelChart label="Vendas" stages={vendas.slice(0, 2)} data-testid="g" />);
    expect(t.leitura()).toBe("61,0%");
  });
});

describe("segmentos", () => {
  const canais: FunnelStage[] = [{ label: "Contatos", value: [600, 400] }, { label: "Fechados", value: [60, 80] }];
  it("a soma é o valor da etapa, e a legenda lê cada segmento na etapa ativa", () => {
    const t = montar({ stages: canais, segments: ["WhatsApp", "Site"] });
    expect(t.leitura()).toBe("14,0%");
    const legenda = () => screen.getAllByRole("listitem").map(l => l.textContent);
    expect(legenda()).toEqual(["WhatsApp: 10,0%", "Site: 20,0%"]);
    t.tecla("ArrowRight");
    expect(legenda()).toEqual(["WhatsApp: 600", "Site: 400"]);
    t.tecla("ArrowRight");
    expect(legenda()).toEqual(["WhatsApp: 60, 10,0%", "Site: 80, 20,0%"]);
    expect(t.trechos()).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    expect(screen.getAllByRole("columnheader").map(c => c.textContent)).toEqual(["Etapa", "Quantidade", "Da etapa anterior", "Do início", "WhatsApp", "Site"]);
  });
  it("etapa sem divisão não é jogada no primeiro segmento", () => {
    const t = montar({ stages: [canais[0]!, { label: "Fechados", value: 140 }], segments: ["WhatsApp", "Site"] });
    const legenda = () => screen.getAllByRole("listitem").map(l => l.textContent);
    expect(legenda()).toEqual(["WhatsApp", "Site", "Sem divisão"]);
    t.tecla("End");
    expect(legenda()).toEqual(["WhatsApp", "Site", "Sem divisão: 140"]);
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    expect(screen.getByRole("row", { name: /^Fechados/ })).toHaveTextContent("Fechados14014,0% (maior perda)14,0%––140");
  });
});

describe("escolher", () => {
  it("clique, Enter e espaço chamam onStageSelect; tecla presa não repete", () => {
    const onStageSelect = vi.fn(), onKeyDown = vi.fn(), t = montar({ onStageSelect, onKeyDown });
    t.tecla("Enter");
    expect(onStageSelect).not.toHaveBeenCalled();
    t.tecla("ArrowRight"); t.tecla("ArrowRight"); t.tecla("Enter");
    expect(onStageSelect).toHaveBeenLastCalledWith(vendas[1], 1);
    fireEvent.keyDown(t.area, { key: "Enter", repeat: true });
    expect(onStageSelect).toHaveBeenCalledTimes(1);
    t.tecla(" ");
    expect(onStageSelect).toHaveBeenCalledTimes(2);
    expect(onKeyDown).toHaveBeenCalled();
    vi.spyOn(t.funil(), "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 400, height: 200 } as DOMRect);
    fireEvent.click(t.funil(), { clientX: 350, clientY: 10 });
    expect(onStageSelect).toHaveBeenLastCalledWith(vendas[3], 3);
  });
  it("a escolhida fica marcada e dá a leitura; na tabela, cada etapa é um botão", () => {
    const onStageSelect = vi.fn(), t = montar({ onStageSelect, selectedStage: "Propostas" });
    expect(t.leitura()).toBe("51,4%");
    expect(t.etapas()[2]!.dataset.selected).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    const tabela = within(screen.getByRole("table"));
    expect(tabela.getByRole("button", { name: "Propostas" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(tabela.getByRole("button", { name: "Fechados" }));
    expect(onStageSelect).toHaveBeenCalledWith(vendas[3], 3);
  });
});

describe("forma", () => {
  it("vertical sozinho quando as etapas não cabem, e quando se pede", () => {
    const doze = Array.from({ length: 12 }, (_, i) => ({ label: `Etapa ${i + 1}`, value: 120 - i * 10 }));
    const t = montar({ stages: doze });
    expect(t.funil().dataset.orientation).toBe("vertical");
    t.rerender(<FunnelChart label="Vendas" stages={doze} orientation="horizontal" data-testid="g" />);
    expect(t.funil().dataset.orientation).toBe("horizontal");
    t.rerender(<FunnelChart label="Vendas" stages={vendas} data-testid="g" />);
    expect(t.funil().dataset.orientation).toBe("horizontal");
    t.rerender(<FunnelChart label="Vendas" stages={[{ label: "contato.importado.da.planilha.de.dezembro@exemplo.com.br", value: 3 }, ...vendas]} data-testid="g" />);
    expect(t.funil().dataset.orientation).toBe("vertical");
  });
  it("em pé, as setas para cima e para baixo também andam, e o leitor de tela ouve", () => {
    const t = montar({ orientation: "vertical" });
    t.tecla("ArrowDown"); t.tecla("ArrowDown");
    expect(screen.getByRole("status")).toHaveTextContent("61,0%");
    t.tecla("ArrowUp");
    expect(t.leitura()).toBe("4.820");
  });
  it("trecho reto não tem curva; cores próprias valem por etapa ou por segmento, sem degradê", () => {
    const t = montar({ curve: "straight", colors: ["red", "blue"] });
    expect(t.trechos().join("")).not.toContain("C");
    expect(t.raiz.querySelector("stop")).toBeNull();
    // A última cor segue nas etapas que sobram.
    expect([...t.raiz.querySelectorAll("[data-trecho] path")].slice(0, 3).map(p => p.getAttribute("fill"))).toEqual(["red", "blue", "blue"]);
    t.rerender(<FunnelChart label="Vendas" stages={[{ label: "A", value: [2, 1] }, { label: "B", value: [1, 1] }]} segments={["X", "Y"]} colors={["red", "blue"]} data-testid="g" />);
    expect([...t.raiz.querySelectorAll("[data-trecho] path")].slice(0, 2).map(p => p.getAttribute("fill"))).toEqual(["red", "blue"]);
  });
});
