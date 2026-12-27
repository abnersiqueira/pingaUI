// Lista, só para ver
import { EventCalendar } from "pingaui";

export default () => (
  <EventCalendar label="Plantões" defaultView="list" defaultDate={new Date(2026, 11, 1)} weekStartsOn={1} height={420} events={[
    { id: "1", title: "Bruno no plantão", start: new Date(2026, 11, 5, 18), end: new Date(2026, 11, 5, 23) },
    { id: "2", title: "Sistema em manutenção", start: new Date(2026, 11, 5, 22), end: new Date(2026, 11, 6, 2), tone: "warning" },
    { id: "3", title: "Escritório fechado", start: new Date(2026, 11, 24), end: new Date(2026, 11, 25), allDay: true, tone: "neutral" },
  ]} />
);
