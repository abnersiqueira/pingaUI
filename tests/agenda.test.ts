import { describe, expect, it } from "vitest";
import { chave, colunas, diasDaVista, faixas, passo, somar, ultimoDia, type CalendarEvent } from "../src/componentes/event-calendar/agenda";

const em = (d: number, h = 0, m = 0) => new Date(2026, 11, d, h, m);
const ev = (id: string, start: Date, end: Date, allDay?: boolean): CalendarEvent => ({ id, title: id, start, end, allDay });
const resumo = (eventos: CalendarEvent[], d: Date) => colunas(eventos, d).map(p => [p.evento.id, p.inicio, p.fim, p.coluna, p.colunas]);

describe("diasDaVista", () => {
  it("semana começa no dia pedido, e o mês traz só as semanas que ocupa", () => {
    expect(diasDaVista("week", em(24), 0).map(chave)).toEqual(["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26"]);
    expect(chave(diasDaVista("week", em(20), 1)[0]!)).toBe("2026-12-14");
    const dezembro = diasDaVista("month", em(24), 0);
    expect([dezembro.length, chave(dezembro[0]!), chave(dezembro.at(-1)!)]).toEqual([35, "2026-11-29", "2027-01-02"]);
    // Fevereiro de 2026 começa no domingo e cabe em quatro.
    expect(diasDaVista("month", new Date(2026, 1, 10), 0)).toHaveLength(28);
    expect(diasDaVista("list", em(24), 0)).toHaveLength(31);
  });
  it("passar de mês no dia 31 não pula fevereiro", () => {
    expect(chave(passo("month", new Date(2026, 0, 31), 1))).toBe("2026-02-01");
    expect(chave(passo("week", em(28), 1))).toBe("2027-01-04");
  });
});

it("somar conta minutos de relógio, passando do dia e do mês", () => {
  expect(somar(em(31, 23, 30), 0, 45)).toEqual(new Date(2027, 0, 1, 0, 15));
  expect(somar(em(1, 0, 10), -1, -15)).toEqual(new Date(2026, 10, 29, 23, 55));
});

describe("colunas", () => {
  it("quem se toca em cadeia divide a largura; encostar não é tocar", () => {
    expect(resumo([ev("a", em(1, 9), em(1, 11)), ev("b", em(1, 10), em(1, 12)), ev("c", em(1, 11), em(1, 13)), ev("d", em(1, 13), em(1, 14))], em(1))).toEqual([
      ["a", 540, 660, 0, 2], ["b", 600, 720, 1, 2], ["c", 660, 780, 0, 2], ["d", 780, 840, 0, 1],
    ]);
  });
  it("evento curto ocupa 30 minutos no desenho, mesmo no fim do dia", () => {
    expect(resumo([ev("a", em(1, 9), em(1, 9, 5)), ev("b", em(1, 9, 10), em(1, 10)), ev("c", em(1, 23, 50), em(1, 23, 55))], em(1))).toEqual([
      ["a", 540, 570, 0, 2], ["b", 550, 600, 1, 2], ["c", 1410, 1440, 0, 1],
    ]);
  });
  it("passar da meia-noite aparece nos dois dias; terminar nela, só no primeiro", () => {
    const plantao = ev("p", em(1, 22), em(2, 6)), festa = ev("f", em(1, 20), em(2));
    expect(colunas([plantao], em(1))[0]).toMatchObject({ inicio: 1320, fim: 1440, antes: false, depois: true });
    expect(colunas([plantao], em(2))[0]).toMatchObject({ inicio: 0, fim: 360, antes: true, depois: false });
    expect(colunas([festa], em(1))[0]).toMatchObject({ fim: 1440, depois: false });
    expect(colunas([festa], em(2))).toEqual([]);
    expect(ultimoDia(festa)).toEqual(em(1));
  });
  it("o que dura o dia inteiro, ou mais de 24 h, fica fora da grade de horas", () => {
    expect(colunas([ev("a", em(1), em(1), true), ev("b", em(1, 9), em(2, 9))], em(1))).toEqual([]);
  });
});

describe("faixas", () => {
  const dias = diasDaVista("week", em(24), 0); // 20 a 26
  const linhas = (eventos: CalendarEvent[], primeiro?: string) => Object.fromEntries(faixas(eventos, dias, primeiro).map(f => [f.evento.id, [f.de, f.ate, f.linha, f.antes, f.depois]]));
  const eventos = [ev("viagem", em(18), em(21), true), ev("curso", em(21, 9), em(21, 10)), ev("feira", em(25), em(30), true), ev("fora", em(28), em(28), true)];
  it("recorta na semana e empilha só o que divide um dia", () => {
    expect(linhas(eventos)).toEqual({ viagem: [0, 1, 0, true, false], curso: [1, 1, 1, false, false], feira: [5, 6, 0, false, true] });
  });
  it("o evento na mão fica na primeira linha", () => {
    expect(linhas(eventos, "curso")).toMatchObject({ curso: [1, 1, 0, false, false], viagem: [0, 1, 1, true, false] });
  });
});
