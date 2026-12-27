import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addMonths, Calendar, DateRangePicker, TimePicker, type DateRange } from "../src";
import { semanasDoMes } from "../src/pecas/calendario";

const dia = (d: number, m = 4, a = 2026) => new Date(a, m, d);
const foco = () => (document.activeElement as HTMLElement).dataset.date;
const teclas = (...lista: (string | [string])[]) => lista.map(t => { const [key, shiftKey] = typeof t === "string" ? [t, false] : [t[0], true]; fireEvent.keyDown(document.activeElement!, { key, shiftKey }); return foco(); });
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: dia(27, 11) }); });
afterEach(() => { vi.useRealTimers(); });

describe("dias", () => {
  it("somar meses para no último dia, e o mês tem sempre seis semanas", () => {
    expect(addMonths(dia(31, 0), 1)).toEqual(dia(28, 1));
    expect(addMonths(dia(29, 1, 2028), -12)).toEqual(dia(28, 1, 2027));
    const s = semanasDoMes(dia(1, 1), 1);
    expect([s.length, s[0]![0], s[5]![6]]).toEqual([6, dia(26, 0), dia(8, 2)]);
  });
});

describe("Calendar", () => {
  it("as setas andam por dia, semana, mês e ano, e pulam os dias desligados", () => {
    const mes = vi.fn();
    render(<Calendar value={dia(14)} onMonthChange={mes} disabledDates={d => d.getDate() === 20} />);
    act(() => screen.getByRole("button", { name: /14 de maio/ }).focus());
    expect(teclas("ArrowRight", "ArrowDown", "Home", "End", "PageDown", "PageUp", ["PageDown"], ["PageUp"])).toEqual(["2026-05-15", "2026-05-22", "2026-05-17", "2026-05-23", "2026-06-23", "2026-05-23", "2027-05-23", "2026-05-23"]);
    expect(mes.mock.calls[0]![0]).toEqual(dia(1, 5));
    expect(teclas("ArrowLeft", "ArrowLeft", "ArrowLeft")).toEqual(["2026-05-22", "2026-05-21", "2026-05-19"]);
  });
  it("não passa dos limites, nem pelas setas nem pelos botões de mês", () => {
    render(<Calendar value={dia(14)} minDate={dia(12)} maxDate={dia(30)} />);
    act(() => screen.getByRole("button", { name: /14 de maio/ }).focus());
    expect(teclas("ArrowLeft", "ArrowLeft", "ArrowLeft", "PageDown")).toEqual(["2026-05-13", "2026-05-12", "2026-05-12", "2026-05-30"]);
    expect(screen.getByRole("button", { name: "Próximo mês" })).toHaveAttribute("aria-disabled", "true");
  });
  it("Hoje escolhe o dia e leva até ele; do servidor, sai sem data", () => {
    const mudou = vi.fn();
    render(<Calendar value={dia(14)} onChange={mudou} showToday />);
    fireEvent.click(screen.getByRole("button", { name: /^Hoje/ }));
    expect(mudou).toHaveBeenCalledWith(dia(27, 11));
    expect(foco()).toBe("2026-12-27");
    expect(renderToString(<Calendar />)).not.toMatch(/2026|data-date/);
  });
});

describe("TimePicker", () => {
  const campo = () => screen.getByRole("combobox"), ativa = () => document.getElementById(campo().getAttribute("aria-activedescendant")!)!.textContent;
  it("abre no horário atual, anda e grava em 24 horas", async () => {
    const mudou = vi.fn();
    render(<TimePicker label="Hora" onChange={mudou} />);
    act(() => campo().focus());
    await userEvent.keyboard("{ArrowDown}"); expect(ativa()).toBe("9:00 AM");
    await userEvent.keyboard("{PageDown}{ArrowDown}"); expect(ativa()).toBe("10:15 AM");
    await userEvent.keyboard("{End}{Enter}");
    expect(mudou).toHaveBeenCalledExactlyOnceWith("23:45");
    expect(campo()).toHaveAccessibleName("Hora 11:45 PM");
  });
  it("controlado e vazio, mostra o texto de apoio, e não 9 horas", () => {
    render(<TimePicker label="Hora" value={undefined} />);
    expect(campo()).toHaveTextContent("Selecione um horário");
  });
});

describe("DateRangePicker", () => {
  const abrir = () => fireEvent.click(screen.getByRole("button", { name: /^Período/ })), clicar = (n: RegExp | string) => fireEvent.click(screen.getByRole("button", { name: n, hidden: true }));
  it("o segundo clique antes do primeiro inverte, e o terceiro recomeça", () => {
    const mudou = vi.fn<(r: DateRange) => void>();
    render(<DateRangePicker months={1} defaultValue={{ start: dia(5), end: dia(12) }} onChange={mudou} />);
    abrir();
    const status = () => screen.getByRole("status", { hidden: true }).textContent;
    clicar(/ 20 de maio/); expect(status()).toBe("Início em 20 de mai. de 2026. Escolha a data final.");
    clicar(/ 8 de maio/); expect(status()).toMatch(/^8.*20 de mai\. de 2026 13 dias$/);
    expect(mudou).not.toHaveBeenCalled();
    clicar("Aplicar"); expect(mudou.mock.calls).toEqual([[{ start: dia(8), end: dia(20) }]]);
  });
  it("Cancelar joga fora o que se escolheu", () => {
    const mudou = vi.fn();
    render(<DateRangePicker months={1} onChange={mudou} />);
    abrir(); clicar("Ontem"); clicar("Cancelar"); abrir();
    expect(screen.getByRole("status", { hidden: true })).toHaveTextContent("Sem datas");
    expect(mudou).not.toHaveBeenCalled();
  });
});
