import { describe, expect, it } from "vitest";
import { mover, vizinho, type Quadro } from "../src/componentes/kanban/mover";

const quadro: Quadro = { novo: ["a", "b", "c"], andamento: [], feito: ["d"] }, colunas = ["novo", "andamento", "feito"], todas = () => true;
const de = (column: string, index: number) => ({ column, index });

describe("mover", () => {
  it("troca de lugar na coluna e entre colunas, sem alterar a entrada", () => {
    expect(mover(quadro, "a", de("novo", 2)).novo).toEqual(["b", "c", "a"]);
    expect(mover(quadro, "b", de("feito", 0))).toEqual({ novo: ["a", "c"], andamento: [], feito: ["b", "d"] });
    expect(mover(quadro, "b", de("andamento", 9)).andamento).toEqual(["b"]);
    expect(quadro.novo).toEqual(["a", "b", "c"]);
  });
  it("cartão ou coluna que não existe não muda nada", () => {
    expect(mover(quadro, "zz", de("feito", 0))).toEqual(quadro);
    expect(mover(quadro, "a", de("sumiu", 0))).toEqual(quadro);
  });
});

describe("vizinho", () => {
  it("sobe e desce, e para nas pontas", () => {
    expect(vizinho(quadro, colunas, de("novo", 1), "ArrowUp", todas)).toEqual(de("novo", 0));
    expect(vizinho(quadro, colunas, de("novo", 0), "ArrowUp", todas)).toBeNull();
    expect(vizinho(quadro, colunas, de("novo", 2), "ArrowDown", todas)).toBeNull();
  });
  it("vai à coluna ao lado, na mesma altura ou no fim dela, mesmo vazia", () => {
    expect(vizinho(quadro, colunas, de("novo", 2), "ArrowRight", todas)).toEqual(de("andamento", 0));
    expect(vizinho(quadro, colunas, de("novo", 2), "ArrowRight", c => c !== "andamento")).toEqual(de("feito", 1));
    expect(vizinho(quadro, colunas, de("feito", 0), "ArrowRight", todas)).toBeNull();
    expect(vizinho(quadro, colunas, de("novo", 0), "ArrowRight", () => false)).toBeNull();
  });
});
