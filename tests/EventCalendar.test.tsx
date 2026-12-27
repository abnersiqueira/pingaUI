import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { EventCalendar, type CalendarEvent, type CalendarEventChange, type EventCalendarProps } from "../src";

const em = (d: number, h = 0, m = 0) => new Date(2026, 11, d, h, m);
// 24 de dezembro de 2026 é uma quinta.
const iniciais: CalendarEvent[] = [
  { id: "reuniao", title: "Reunião", start: em(24, 14), end: em(24, 15) },
  { id: "viagem", title: "Viagem", start: em(22), end: em(23), allDay: true },
  { id: "feriado", title: "Natal", start: em(25), end: em(25), allDay: true, readOnly: true },
];
function Agenda({ salvar, eventos = iniciais, ...props }: Partial<EventCalendarProps> & { salvar?: (m: CalendarEventChange) => void | Promise<void>; eventos?: CalendarEvent[] }) {
  const [events, setEvents] = useState(eventos);
  const aplicar = ({ event, start, end }: CalendarEventChange) => setEvents(a => a.map(e => e.id === event.id ? { ...e, start, end } : e));
  return <EventCalendar label="Agenda" events={events} defaultDate={em(24)} onEventChange={m => { const r = salvar?.(m); if (r) return r.then(() => aplicar(m)); aplicar(m); }} {...props} />;
}
const evento = (nome: string | RegExp) => screen.getByRole("button", { name: nome });
const teclas = (...lista: (string | [string])[]) => { for (const t of lista) fireEvent.keyDown(document.activeElement!, Array.isArray(t) ? { key: t[0], shiftKey: true } : { key: t }); };
const situacao = () => screen.getByRole("status").textContent;

describe("EventCalendar", () => {
  it("mostra a semana, cada evento com o quando no nome", () => {
    render(<Agenda />);
    expect(evento("Reunião, quinta-feira, 24 de dezembro, 14:00 às 15:00")).toBeVisible();
    expect(evento(/^Viagem, .*22.*23 de dezembro, dia inteiro$/)).toBeVisible();
    expect(screen.getAllByRole("group", { name: /-feira|sábado|domingo/ })).toHaveLength(7);
  });

  it("pelo teclado: pega, muda hora e dia, anuncia, solta e mantém o foco", () => {
    const salvar = vi.fn();
    render(<Agenda salvar={salvar} />);
    evento(/^Reunião/).focus();
    teclas(" ", "ArrowDown", "ArrowRight");
    expect(situacao()).toBe("sexta-feira, 25 de dezembro, 14:15 às 15:15");
    expect(salvar).not.toHaveBeenCalled();
    teclas([ "ArrowDown" ], " ");
    expect(salvar).toHaveBeenCalledExactlyOnceWith({ event: iniciais[0], start: em(25, 14, 15), end: em(25, 15, 30) });
    expect(evento("Reunião, sexta-feira, 25 de dezembro, 14:15 às 15:30")).toHaveFocus();
  });

  it("Esc devolve; o fim não passa do começo; quem é só leitura não se move", () => {
    const salvar = vi.fn();
    render(<Agenda salvar={salvar} />);
    evento(/^Reunião/).focus();
    teclas(" ", ...Array<[string]>(10).fill(["ArrowUp"]));
    expect(situacao()).toContain("14:00 às 14:15");
    teclas("Escape");
    expect(situacao()).toBe("Reunião ficou no horário de antes.");
    expect(evento(/14:00 às 15:00/)).toHaveFocus();
    evento(/^Natal/).focus();
    teclas(" ", "ArrowRight", " ");
    expect(salvar).not.toHaveBeenCalled();
  });

  it("mover para fora da semana leva a agenda junto, com o foco", () => {
    const mudou = vi.fn();
    render(<Agenda onDateChange={mudou} />);
    evento(/^Reunião/).focus();
    teclas(" ", "ArrowRight", "ArrowRight", "ArrowRight");
    expect(mudou).toHaveBeenCalledExactlyOnceWith(em(27, 14));
    expect(evento(/^Reunião, domingo, 27/)).toHaveFocus();
    teclas(" ");
    expect(evento(/^Reunião, domingo, 27/)).toHaveFocus();
  });

  it("se o sistema recusa, o evento volta e o anúncio diz", async () => {
    let recusar = () => {};
    render(<Agenda salvar={() => new Promise((_, r) => { recusar = () => r(new Error("ocupado")); })} />);
    evento(/^Reunião/).focus();
    teclas(" ", "ArrowRight", " ");
    expect(evento(/^Reunião, sexta/)).toHaveAttribute("aria-busy", "true");
    await act(async () => recusar());
    expect(evento(/^Reunião, quinta/)).toHaveFocus();
    expect(situacao()).toBe("Não foi possível mudar Reunião. Voltou para quinta-feira, 24 de dezembro, 14:00 às 15:00.");
  });

  it("sem onEventChange, nada se move, e o clique abre", () => {
    const abrir = vi.fn();
    render(<Agenda onEventChange={undefined} onEventSelect={abrir} />);
    evento(/^Reunião/).focus();
    teclas(" ", "ArrowRight");
    expect(evento(/^Reunião, quinta/)).toHaveFocus();
    fireEvent.click(evento(/^Reunião/));
    expect(abrir).toHaveBeenCalledExactlyOnceWith(iniciais[0]);
  });

  it("horário vazio: um só no Tab, setas andam, e devolve uma hora", () => {
    const escolher = vi.fn();
    render(<Agenda onSlotSelect={escolher} />);
    const vagas = () => screen.getAllByRole("button", { name: /^[^,]+, \d+ de dezembro, \d\d:00$/ });
    expect(vagas()).toHaveLength(168);
    expect(vagas().filter(v => v.tabIndex === 0)).toHaveLength(1);
    vagas().find(v => v.tabIndex === 0)!.focus();
    const antes = document.activeElement!.getAttribute("aria-label")!;
    teclas("ArrowDown");
    expect(document.activeElement!.getAttribute("aria-label")).toBe(antes.replace("08:00", "09:00"));
    fireEvent.click(evento("quarta-feira, 23 de dezembro, 10:00"));
    expect(escolher).toHaveBeenCalledWith({ start: em(23, 10), end: em(23, 11), allDay: false });
  });

  it("no mês, o que não cabe vira +2 e leva ao dia", () => {
    const muitos = Array.from({ length: 5 }, (_, i): CalendarEvent => ({ id: String(i), title: `Visita ${i}`, start: em(10, 9 + i), end: em(10, 10 + i) }));
    const vista = vi.fn();
    render(<Agenda eventos={muitos} defaultView="month" onViewChange={vista} />);
    expect(screen.getAllByRole("button", { name: /^Visita/ })).toHaveLength(3);
    fireEvent.click(evento("+2, quinta-feira, 10 de dezembro"));
    expect(vista).toHaveBeenCalledWith("day");
    expect(screen.getAllByRole("button", { name: /^Visita/ })).toHaveLength(5);
    expect(screen.getByText("quinta-feira, 10 de dezembro")).toBeVisible();
  });

  it("navega por período, e a lista diz quando o mês está vazio", () => {
    render(<Agenda defaultView="list" />);
    expect(within(screen.getByRole("region", { name: "sexta-feira, 25 de dezembro" })).getByText("Natal")).toBeVisible();
    fireEvent.click(evento("Próximo"));
    expect(screen.getByText("janeiro de 2027")).toBeVisible();
    expect(screen.getByText("Nenhum evento neste mês.")).toBeVisible();
  });
});
