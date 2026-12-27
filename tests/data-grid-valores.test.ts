import { describe, expect, it } from "vitest";
import { copiar, ler, lerData, lerNumero, mostrar } from "../src/componentes/data-grid/valores";
import { comFormula, deTsv, paraTsv, semFormula } from "../src/componentes/data-grid/tsv";

describe("número em pt-BR", () => {
  it.each([
    ["1.234,56", 1234.56], ["1234,5", 1234.5], ["1.234", 1234], ["1.234.567", 1234567], ["1,5", 1.5], ["1.5", 1.5], ["0.500", 0.5], ["1,234", 1.234],
    ["1,234.56", 1234.56], ["1,234,567", 1234567], ["R$ 1.234,56", 1234.56], ["R$\u00a0-12,00", -12], ["-R$ 12", -12], ["−7", -7], ["(1.200,00)", -1200],
    [",5", 0.5], ["3,2E+3", 3200], ["\u200b42 ", 42], ["-0", 0],
  ])("%s é %d", (texto, valor) => expect(Object.is(lerNumero(texto), valor)).toBe(true));
  it.each(["abc", "1.2.3", "12%", "1,2,3", "12 reais", "--5", "(-5)", "", "12345678901234567890"])("%s não é um número que caiba", texto => expect(lerNumero(texto)).toBeUndefined());
});

describe("data", () => {
  it.each([
    ["26/12/2026", "2026-12-26"], ["1/2/26", "2026-02-01"], ["1/2/71", "1971-02-01"], ["26-12-2026", "2026-12-26"], ["26.12.2026", "2026-12-26"], ["26122026", "2026-12-26"],
    ["2026-12-26", "2026-12-26"], ["2026-12-26T03:00:00Z", "2026-12-26"], ["26/12/2026 14:30", "2026-12-26"], ["29/02/2028", "2028-02-29"], ["5/3", `${new Date().getFullYear()}-03-05`],
  ])("%s é %s", (texto, valor) => expect(lerData(texto)).toBe(valor));
  it.each(["31/02/2026", "12/26/2026", "29/02/2026", "ontem", "0/1/2026", "26/12/206"])("%s não existe", texto => expect(lerData(texto)).toBeUndefined());
});

describe("tipos", () => {
  const etapa = { key: "e", header: "Etapa", type: "select" as const, options: [{ value: "neg", label: "Negociação" }, { value: "fim", label: "Fechado" }] };
  const col = (type: "text" | "number" | "money" | "date" | "checkbox") => ({ key: "k", header: "K", type });
  it("mostra em português", () => {
    expect(mostrar(col("number"), 1234.5, {})).toBe("1.234,5");
    expect(mostrar(col("money"), -1234.5, {})).toBe("-R$\u00a01.234,50");
    expect(mostrar(col("date"), "2026-12-26", {})).toBe("26/12/2026");
    expect(mostrar(col("date"), new Date(2026, 11, 26), {})).toBe("26/12/2026");
    expect(mostrar(etapa, "neg", {})).toBe("Negociação");
    expect(mostrar(etapa, "antiga", {})).toBe("antiga");
    expect(mostrar(col("text"), null, {})).toBe("");
  });
  it("copia sem milhar nem R$, e volta igual", () => {
    for (const [c, v, t] of [[col("money"), -1234.5, "-1234,50"], [col("number"), 0.125, "0,125"], [col("date"), "2026-01-05", "05/01/2026"], [etapa, "neg", "Negociação"], [col("checkbox"), true, "Sim"], [col("text"), "a\nb", "a\nb"]] as const) {
      expect(copiar(c, v, {})).toBe(t);
      expect(ler(c, t, {})).toBe(v);
    }
  });
  it("lê escolha sem acento nem maiúscula, pelo nome ou pelo valor; e marca em várias formas", () => {
    expect(ler(etapa, "negociacao", {})).toBe("neg");
    expect(ler(etapa, "FIM", {})).toBe("fim");
    expect(ler(etapa, "outra", {})).toBeUndefined();
    expect(["sim", "VERDADEIRO", "1", "true"].map(t => ler(col("checkbox"), t, {}))).toEqual([true, true, true, true]);
    expect(["não", "falso", "0", ""].map(t => ler(col("checkbox"), t, {}))).toEqual([false, false, false, false]);
    expect(ler(col("checkbox"), "talvez", {})).toBeUndefined();
  });
  it("vazio é null, menos em texto; e dinheiro fica com duas casas", () => {
    expect(ler(col("number"), " ", {})).toBeNull();
    expect(ler(col("date"), "", {})).toBeNull();
    expect(ler(col("text"), "", {})).toBe("");
    expect(ler(col("money"), "1,005", {})).toBe(1.01);
  });
  it("format e parse da coluna valem no lugar dos do tipo", () => {
    const porcento = { key: "p", header: "P", format: (v: unknown) => `${v}%`, parse: (t: string) => (/^\d+%?$/.test(t) ? Number.parseInt(t) : undefined) };
    expect(mostrar(porcento, 12, {})).toBe("12%");
    expect(ler(porcento, "15%", {})).toBe(15);
    expect(ler(porcento, "x", {})).toBeUndefined();
  });
});

describe("TSV", () => {
  it("vai e volta com quebra de linha, tabulação e aspas", () => {
    const m = [["a", "b\nc", "d\te"], ['"oi"', 'disse "oi"', ""]];
    expect(deTsv(paraTsv(m))).toEqual(m);
  });
  it("lê o que o Excel manda: \\r\\n, aspas dobradas e a quebra que sobra no fim", () => {
    expect(deTsv('a\t"b ""x""\r\nc"\r\nd\te\r\n')).toEqual([["a", 'b "x"\r\nc'.replace("\r", "")], ["d", "e"]]);
    expect(deTsv("só")).toEqual([["só"]]);
    expect(deTsv("a\r\n\r\nb")).toEqual([["a"], [""], ["b"]]);
  });
  it("aspas soltas no começo são texto", () => expect(deTsv('"oi" disse\tb')).toEqual([['"oi" disse', "b"]]));
  it("um texto enorme de aspas abertas não trava", () => {
    const antes = performance.now();
    expect(deTsv('"a\t'.repeat(50_000))[0]).toHaveLength(50_001);
    expect(performance.now() - antes).toBeLessThan(1500);
  });
});

describe("fórmula", () => {
  it.each(["=1+1", "=HYPERLINK(\"http://x\")", "@SUM(A1)", "+cmd|' /C calc'!A0", "-2+3+cmd|' /C calc'!A0", " =1+1", "\t=1", "＝1+1", "- ligar amanhã"])("%s ganha um apóstrofo", t => expect(semFormula(t)).toBe(`'${t}`));
  it.each(["-1234,56", "+55 (11) 98765-4321", "+5511987654321", "-", "a=b", "Ana", ""])("%s sai como está", t => expect(semFormula(t)).toBe(t));
  it.each(["=a", "'=a", "''=a", "'-5", "-5", "'texto", "@x"])("%s volta igual", t => expect(comFormula(semFormula(t))).toBe(t));
});
