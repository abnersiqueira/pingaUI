// Os estados e os dados difíceis
import { ForecastChart, type ForecastPoint } from "pingaui";

const dias = (valores: (number | null)[], previsto: number[] = [], folga = 0): ForecastPoint[] => [
  ...valores.map((value, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, value })),
  ...previsto.map((forecast, i): ForecastPoint => ({ date: `2026-11-${String(valores.length + i + 1).padStart(2, "0")}`, forecast, ranges: [[forecast - folga * (i + 1), forecast + folga * (i + 1)]] })),
];
const titulo = { margin: "0 0 8px", color: "var(--g-muted)", fontSize: 13 };
const casos: [string, Omit<Parameters<typeof ForecastChart>[0], "label">][] = [
  ["Saldo negativo", { data: dias([12, 7, -4, -11, -6, 3], [8, 12, 15], 4) }],
  ["Com lacunas", { data: dias([31, 34, null, null, 38, null, 41, 40, 44], [46, 47], 3) }],
  ["Um período só", { data: dias([42]) }],
  ["Só previsão", { data: dias([], [18, 22, 27, 25], 2) }],
  ["Carregando", { data: [], status: "loading" }],
  ["Vazio", { data: [] }],
  ["Falhou", { data: [], status: "error", onRetry: () => {} }],
];

export default () => (
  <div style={{ display: "grid", gap: 24, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }}>
    {casos.map(([nome, props]) => <div key={nome} style={{ minWidth: 0 }}><p style={titulo}>{nome}</p><ForecastChart label="Saldo do dia" height={170} {...props} /></div>)}
  </div>
);
