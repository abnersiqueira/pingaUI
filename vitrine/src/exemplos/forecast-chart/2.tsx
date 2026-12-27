// Duas faixas, meta e ano anterior
import { ForecastChart, type ForecastPoint } from "pingaui";

const vendas = [412, 398, 455, 471, 463, 502, 518, 497, 541], previstas = [556, 572, 581, 604], antes = [351, 342, 380, 402, 398, 421, 440, 433, 452, 470, 481, 476, 512];
const data: ForecastPoint[] = antes.map((previous, i) => {
  const date = `2026-${String(i + 1).padStart(2, "0")}`, k = i - vendas.length, p = previstas[k]!;
  const base = { date: i < 12 ? date : "2027-01", previous, target: i < 6 ? 450 : 540 };
  return k < 0 ? { ...base, value: vendas[i] } : { ...base, forecast: p, ranges: [[p - 9 * (k + 1), p + 9 * (k + 1)], [p - 21 * (k + 1), p + 24 * (k + 1)]] };
});

export default () => <ForecastChart label="Vendas por mês" data={data} rangeLabels={["50%", "90%"]} labels={{ previous: "Ano anterior" }} />;
