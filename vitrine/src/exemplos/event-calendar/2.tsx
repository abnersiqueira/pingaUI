// Mês, com uma mudança que o sistema recusa
import { EventCalendar, toast, type CalendarEvent } from "pingaui";
import { useState } from "react";

const iniciais: CalendarEvent[] = [
  { id: "ferias", title: "Férias da Carla", start: new Date(2026, 11, 14), end: new Date(2026, 11, 18), allDay: true, tone: "success" },
  { id: "natal", title: "Natal", start: new Date(2026, 11, 25), end: new Date(2026, 11, 25), allDay: true, tone: "danger", readOnly: true },
  { id: "auditoria", title: "Auditoria (não muda)", start: new Date(2026, 11, 9), end: new Date(2026, 11, 10), allDay: true, tone: "warning" },
  ...["Padaria Sol", "Loja Azul", "Clínica Vida", "Auto Center", "Pet Feliz"].map((nome, i): CalendarEvent => ({ id: nome, title: nome, start: new Date(2026, 11, 22, 9 + i), end: new Date(2026, 11, 22, 10 + i) })),
];

export default function Exemplo() {
  const [eventos, setEventos] = useState(iniciais);
  return (
    <EventCalendar
      label="Visitas de dezembro" events={eventos} defaultView="month" defaultDate={new Date(2026, 11, 15)} height={600}
      onEventChange={async ({ event, start, end }) => {
        await new Promise(pronto => setTimeout(pronto, 700));
        if (event.id === "auditoria") { toast({ title: "A data da auditoria não pode mudar", tone: "danger" }); throw new Error("recusado"); }
        setEventos(atuais => atuais.map(e => e.id === event.id ? { ...e, start, end } : e));
      }}
    />
  );
}
