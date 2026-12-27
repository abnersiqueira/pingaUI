// Semana, com criar, mover e abrir
import { EventCalendar, toast, type CalendarEvent } from "pingaui";
import { useState } from "react";

const hoje = new Date();
const em = (dias: number, hora: number, minuto = 0) => new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias, hora, minuto);
const iniciais: CalendarEvent[] = [
  { id: "1", title: "Reunião do time", start: em(0, 9), end: em(0, 10) },
  { id: "2", title: "Visita à Padaria Sol", start: em(0, 9, 30), end: em(0, 11), tone: "success" },
  { id: "3", title: "Treinamento", start: em(1, 14), end: em(1, 16, 30), tone: "warning" },
  { id: "4", title: "Plantão da Ana", start: em(-1, 22), end: em(0, 6), tone: "neutral" },
  { id: "5", title: "Feira do varejo", start: em(-1, 0), end: em(1, 0), allDay: true, tone: "danger" },
];

export default function Exemplo() {
  const [eventos, setEventos] = useState(iniciais);
  return (
    <EventCalendar
      label="Agenda do time" events={eventos} height={560}
      onEventChange={({ event, start, end }) => setEventos(eventos.map(e => e.id === event.id ? { ...e, start, end } : e))}
      onEventSelect={e => { toast({ title: e.title }); }}
      onSlotSelect={({ start, end, allDay }) => setEventos([...eventos, { id: crypto.randomUUID(), title: "Novo evento", start, end, allDay }])}
    />
  );
}
