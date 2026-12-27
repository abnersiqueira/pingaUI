import { globSync, readFileSync } from "node:fs";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { FormField } from "../src";
import { caminho, corDaSerie, marcas } from "../src/graficos/escala";
import { Moldura, type ChartBaseProps } from "../src/graficos/Moldura";
import { MarcaSituacao } from "../src/ia/MarcaSituacao";
import { situacoes } from "../src/ia/situacao";
import { Leitura } from "../src/pecas/Leitura";

function Grafico(props: Partial<ChartBaseProps>) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const dados = [10, 20, 30];
  return <Moldura label="Receita" {...props} total={3} ativo={ativo} aoMudar={setAtivo} valor={`R$ ${ativo === null ? 60 : dados[ativo]}`} detalhe={ativo === null ? "no total" : `no mês ${ativo + 1}`}
    tabela={{ colunas: ["Mês", "Valor"], linhas: dados.map((d, i) => [`Mês ${i + 1}`, d]) }}>{() => <svg />}</Moldura>;
}

describe("escala", () => {
  it("marcas redondas que cobrem os dados, inclusive negativos e tudo igual", () => {
    expect(marcas(0, 97, 4)).toEqual([0, 25, 50, 75, 100]);
    expect(marcas(-12, 30, 4)).toEqual([-20, 0, 20, 40]);
    expect(marcas(0, 0.7, 4)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
    expect(marcas(5, 5, 4).length).toBeGreaterThan(1);
  });
  it("a curva passa pelos pontos e não inventa pico entre eles", () => {
    const d = caminho([[0, 10], [10, 10], [20, 0], [30, 0]]), y = [...d.matchAll(/,(-?[\d.]+)/g)].map(m => Number(m[1]));
    expect(d.startsWith("M0,10")).toBe(true);
    expect(Math.max(...y)).toBe(10);
    expect(Math.min(...y)).toBe(0);
    expect(caminho([])).toBe("");
    expect(caminho([[3, 4]])).toBe("M3,4");
  });
  it("a cor segue a série, e a pessoa pode trocar", () => {
    expect(corDaSerie(0)).toBe("var(--pinga-series-1)");
    expect(corDaSerie(1, ["red"])).toBe("var(--pinga-series-3)");
    expect(corDaSerie(0, ["red"])).toBe("red");
  });
});

describe("Leitura", () => {
  it("o leitor de tela recebe o texto inteiro, uma vez", () => {
    const { container, rerender } = render(<Leitura>R$ 1.284</Leitura>);
    expect(container.querySelector("[data-texto]")).toHaveTextContent("R$ 1.284");
    expect(container.querySelector("[aria-hidden]")).toBeInTheDocument();
    const unidade = container.querySelectorAll("[data-casa]")[3];
    rerender(<Leitura>R$ 11.285</Leitura>);
    // A casa das unidades é a mesma: só o algarismo rola.
    expect(container.querySelectorAll("[data-casa]")[4]).toBe(unidade);
  });
});

describe("Moldura de gráfico", () => {
  it("setas leem ponto a ponto no cabeçalho, Esc e sair voltam ao total", () => {
    render(<Grafico />);
    const area = screen.getByRole("group", { name: "Receita" });
    act(() => area.focus());
    fireEvent.keyDown(area, { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("R$ 10, no mês 1");
    fireEvent.keyDown(area, { key: "End" });
    expect(screen.getByRole("status")).toHaveTextContent("R$ 30, no mês 3");
    fireEvent.keyDown(area, { key: "ArrowLeft" });
    expect(screen.getByText("no mês 2")).toBeInTheDocument();
    fireEvent.keyDown(area, { key: "Escape" });
    expect(screen.getByText("no total")).toBeInTheDocument();
  });
  it("os mesmos números em tabela", () => {
    render(<Grafico />);
    fireEvent.click(screen.getByRole("button", { name: "Ver em tabela" }));
    expect(within(screen.getByRole("table", { name: "Receita" })).getAllByRole("row")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Ver em gráfico" })).toBeInTheDocument();
  });
  it("andar pelos pontos não redesenha a tabela que fica só para o leitor de tela", () => {
    const linhas = [["Mês 1", 1], ["Mês 2", 2]], percorrer = vi.spyOn(linhas, "map");
    const montar = (ativo: number | null) => <Moldura label="Receita" tableToggle={false} total={2} ativo={ativo} aoMudar={() => {}} valor="1" detalhe={`${ativo}`} tabela={{ colunas: ["Mês", "Valor"], linhas }}>{() => <svg />}</Moldura>;
    const { rerender } = render(montar(null));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    percorrer.mockClear();
    rerender(montar(1));
    expect(percorrer).not.toHaveBeenCalled();
  });
  it("carregando, vazio e erro com tentar de novo", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Grafico status="loading" />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando");
    rerender(<Grafico status="empty" />);
    expect(screen.getByText("Nada para mostrar neste período")).toBeInTheDocument();
    rerender(<Grafico status="error" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.queryByRole("table")).toBeNull();
  });
  it("classe, estilo, partes, aparência e textos se trocam", () => {
    render(<Grafico className="fora" style={{ maxWidth: 300 }} appearance="none" classNames={{ value: "grande" }} labels={{ table: "Dados" }} data-testid="g" />);
    const g = screen.getByTestId("g");
    expect(g).toHaveClass("fora");
    expect(g).toHaveStyle({ maxWidth: "300px" });
    expect(g.dataset.appearance).toBe("none");
    expect(g.querySelector(".grande")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dados" })).toBeInTheDocument();
  });
  it("desenha no servidor", () => expect(renderToString(<Grafico />)).toContain("Receita"));
});

it("cada situação da IA tem desenho e nome próprios, também sem cor", () => {
  const desenhos = situacoes.map(s => renderToString(<MarcaSituacao status={s} />).replace(/data-status="\w+"/, ""));
  expect(new Set(desenhos).size).toBe(situacoes.length);
});

describe("custo por tecla", () => {
  // O React reescreve o atributo value a cada tecla, e o navegador refaz o estilo da página inteira por causa de um :has() que o cite.
  it("nenhum :has() olha o atributo value", () => {
    for (const f of globSync("src/**/*.css")) expect(readFileSync(f, "utf8"), f).not.toMatch(/:has\([^{]*\[value/);
  });
  it("FormField marca a lista cuja primeira opção é vazia, e só ela", () => {
    const { container, rerender } = render(<FormField label="Etapa"><select><option value="">Escolha</option><option>Nova</option></select></FormField>);
    expect(container.querySelector("[data-placeholder]")).not.toBeNull();
    rerender(<FormField label="Etapa"><select><option>Nova</option></select></FormField>);
    expect(container.querySelector("[data-placeholder]")).toBeNull();
  });
});
