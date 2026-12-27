import { act, render, screen } from "@testing-library/react";
import { globSync, readFileSync } from "node:fs";
import { useEffect, useLayoutEffect, useState, version } from "react";
import { describe, expect, it } from "vitest";
import { useEvento } from "../src/ganchos/useEvento";
import { inerte } from "../src/lib/inerte";

describe("React 18.2", () => {
  const codigo = globSync("src/**/*.{ts,tsx}").map(f => ({ f, texto: readFileSync(f, "utf8") }));

  it("nenhum arquivo usa useEffectEvent, que só existe a partir do React 19.2 e impede o pacote de abrir antes disso", () => {
    expect(codigo.filter(c => /import[^;]*\buseEffectEvent\b/.test(c.texto)).map(c => c.f)).toEqual([]);
  });

  it("todo inert em JSX passa por inerte(): o React 18 descarta true, e o painel fechado continuaria no Tab", () => {
    expect(codigo.filter(c => /\sinert=\{(?!inerte\()/.test(c.texto)).map(c => c.f)).toEqual([]);
  });

  it("todo componente público que aceita ref usa forwardRef: no React 18, ref não chega como propriedade", () => {
    const publico = /export interface \w+(?:<[^>]*>)?[^{]*\{(?:(?!\n\}).)*\n  ref\?: Ref</s;
    expect(codigo.filter(c => publico.test(c.texto) && !c.texto.includes("forwardRef")).map(c => c.f)).toEqual([]);
    expect(codigo.filter(c => publico.test(c.texto)).length).toBeGreaterThanOrEqual(14);
  });

  it("peça interna que recebe ref também usa forwardRef: sem ele, o popLayout não solta quem está saindo", () => {
    const comoPropriedade = /function [A-Z]\w*(?:<[^>]*>)?\((?:\{[^{}]*\bref\b[^{}]*\}: |props: HTMLMotionProps)/;
    expect(codigo.filter(c => comoPropriedade.test(c.texto)).map(c => c.f)).toEqual([]);
  });

  it("inerte escreve o que cada versão entende", () => {
    expect(inerte(true)).toBe(Number.parseInt(version) >= 19 ? true : "");
    expect(inerte(false)).toBeUndefined();
    expect(inerte(undefined)).toBeUndefined();
  });

  it("useEvento devolve sempre a mesma função, que lê o valor mais novo já no efeito de layout", () => {
    const funcoes = new Set<unknown>(), lidos: number[] = [];
    let somar = () => {};
    function Peca() {
      const [n, setN] = useState(1);
      somar = () => setN(v => v + 1);
      const ler = useEvento((extra: number) => n * 10 + extra);
      funcoes.add(ler);
      useLayoutEffect(() => { lidos.push(ler(1)); }, [n, ler]);
      useEffect(() => { lidos.push(ler(2)); }, [n, ler]);
      return <p>{n}</p>;
    }
    render(<Peca />);
    act(() => somar());
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(lidos).toEqual([11, 12, 21, 22]);
    expect(funcoes.size).toBe(1);
  });
});
