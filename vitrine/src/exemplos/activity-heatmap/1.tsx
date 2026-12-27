// Atividade por dia, em um ano
import { ActivityHeatmap } from "pingaui";

const dias = Array.from({ length: 364 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10), count: (i * 7) % 11 }));
export default () => <ActivityHeatmap label="Conversas" period="2026" unit={{ one: "conversa", other: "conversas" }} days={dias} />;
