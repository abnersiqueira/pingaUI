// Receita e clientes, com previsão
import { ForecastChart, SegmentedControl, type ForecastPoint } from "pingaui";
import { useState } from "react";

const meses = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03", "2027-04"];
const montar = (valores: number[], folga: number[]): ForecastPoint[] => meses.map((date, i) => {
  const v = valores[i]!, f = folga[i - 8]!;
  return i < 8 ? { date, value: v } : { date, forecast: v, ranges: [[v - f, v + f]] };
});
const medidas = {
  receita: { label: "Receita recorrente", data: montar([48.9, 50.2, 49.8, 53.6, 57.1, 58, 62.3, 66.9, 69.1, 72, 74.2, 77.5], [1.4, 3, 4.7, 6.8]), formatValue: (v: number, onde: string) => (onde === "axis" ? `${v} mil` : `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mil`) },
  clientes: { label: "Clientes ativos", data: montar([142, 151, 149, 163, 171, 168, 182, 190, 195, 203, 209, 217], [4, 8, 13, 19]), formatValue: undefined },
};

export default function Exemplo() {
  const [medida, setMedida] = useState<string>("receita");
  return <ForecastChart {...medidas[medida as keyof typeof medidas]} actions={<SegmentedControl label="Medida" value={medida} onValueChange={setMedida} options={[{ value: "receita", label: "Receita" }, { value: "clientes", label: "Clientes" }]} />} />;
}
