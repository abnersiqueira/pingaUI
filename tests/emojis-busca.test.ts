import { describe, expect, it } from "vitest";
import { andar, buscar, comTom, ler, semTom } from "../src/componentes/emoji-picker/emojis-busca";
import dados from "../src/componentes/emoji-picker/emojis";

const grupos = ler(dados), todos = grupos.flat();
const achar = (texto: string) => buscar(todos, texto).map(e => e.emoji);

describe("dados", () => {
  it("nove categorias, sem repetir e sem linha quebrada", () => {
    expect(grupos).toHaveLength(9);
    expect(todos.length).toBeGreaterThan(1800);
    expect(new Set(todos.map(e => e.emoji)).size).toBe(todos.length);
    expect(todos.every(e => e.emoji && e.nome && !/[a-z]/i.test(e.emoji))).toBe(true);
  });
});

describe("buscar", () => {
  it("sem acento, sem maiúscula, por começo de palavra", () => {
    expect(achar("coracao vermelho")[0]).toBe("❤️");
    expect(achar("CORAÇÃO VERM")).toContain("❤️");
    expect(achar("oração")).not.toContain("❤️");
  });
  it("o nome vem antes dos termos, e o que não existe não traz nada", () => {
    expect(achar("foguete")[0]).toBe("🚀");
    expect(achar("cachorro")[0]).toBe("🐕");
    expect(achar("xyzw")).toEqual([]);
    expect(achar("  ")).toEqual([]);
  });
});

it("comTom troca cada pessoa do emoji, e semTom desfaz", () => {
  expect(comTom("👋", 3)).toBe("👋🏽");
  expect(comTom("☝️", 1)).toBe("☝🏻");
  expect(comTom("👩‍🚀", 5)).toBe("👩🏿‍🚀");
  expect(comTom("👋", 0)).toBe("👋");
  expect(semTom("👩🏿‍🚀")).toBe("👩‍🚀");
  expect(semTom("☝🏻")).toBe(semTom("☝️"));
});

describe("andar", () => {
  // Linhas de 4:  0 1 2 3 / 4 5   |   6 7 8   |   9 10 11 12 / 13
  const ir = (de: number, tecla: string) => andar([6, 3, 5], 4, de, tecla);
  it("para baixo: linha incompleta leva ao último; no fim do grupo, à mesma coluna do próximo", () => {
    expect([ir(0, "ArrowDown"), ir(3, "ArrowDown"), ir(4, "ArrowDown"), ir(5, "ArrowDown"), ir(8, "ArrowDown"), ir(13, "ArrowDown")]).toEqual([4, 5, 6, 7, 11, 13]);
  });
  it("para cima: entra pela última linha do grupo de antes, e da primeira sai", () => {
    expect([ir(13, "ArrowUp"), ir(12, "ArrowUp"), ir(6, "ArrowUp"), ir(8, "ArrowUp"), ir(4, "ArrowUp"), ir(2, "ArrowUp")]).toEqual([9, 8, 4, 5, 0, null]);
  });
  it("lados, linha e grupo", () => {
    expect([ir(5, "ArrowRight"), ir(6, "ArrowLeft"), ir(0, "ArrowLeft"), ir(13, "ArrowRight")]).toEqual([6, 5, 0, 13]);
    expect([ir(5, "Home"), ir(4, "End"), ir(1, "End")]).toEqual([4, 5, 3]);
    expect([ir(2, "PageDown"), ir(11, "PageDown"), ir(11, "PageUp"), ir(9, "PageUp"), ir(0, "PageUp")]).toEqual([6, 13, 9, 6, 0]);
  });
});
