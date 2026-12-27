// Outra marca, com cores, formatos e medidas próprias
import { ForecastChart, PingaTheme, type ForecastPoint } from "pingaui";
import type { CSSProperties } from "react";

const semanas = [62, 58, 66, 71, 69, 77, 74], estimadas = [79, 84, 86, 91];
const data: ForecastPoint[] = [...semanas.map((value, i) => ({ date: `S${i + 1}`, value })), ...estimadas.map((forecast, i): ForecastPoint => ({ date: `S${i + 8}`, forecast, ranges: [[forecast - 3 - i * 2, forecast + 3 + i * 3]] }))];
const medidas = { "--g-forecast-chart-line": "3px", "--g-forecast-chart-area": 0, "--g-forecast-chart-range": 0.24, "--g-chart-value-size": "34px" } as CSSProperties;

export default () => (
  <div>
    <PingaTheme accent="#e4572e" shape="square">
      <ForecastChart label="Pães vendidos por semana" data={data} target={80} appearance="flat" curve="linear" showGrid={false} includeZero height={260} style={medidas}
        colors={["#e4572e", "#c98a00", "#2a9d8f"]} formatValue={(v, onde) => (onde === "axis" ? String(v) : `${v} pães`)} formatDate={(d, onde) => (onde === "axis" ? d : d.replace("S", "semana "))}
        labels={{ forecast: "Estimativa", forecastAt: (quando, [faixa]) => `Estimativa da ${quando}, de ${faixa!.low} a ${faixa!.high}`, actualAt: (quando, variacao, antes) => `Na ${quando}${variacao ? `, ${variacao} sobre ${antes}` : ""}` }} />
    </PingaTheme>
  </div>
);
