// A previsão chega aos poucos, e pode ser recalculada
import { Button, ForecastChart, type ForecastPoint } from "pingaui";
import { useEffect, useState } from "react";

const real = [320, 338, 331, 352, 347, 366, 371, 389, 382, 401, 396, 412, 418, 409];
const montar = (chegaram: number, ritmo: number): ForecastPoint[] => Array.from({ length: 28 }, (_, i) => {
  // Todos os dias existem desde o início: a escala não anda enquanto a previsão chega.
  const date = `2026-12-${String(i + 1).padStart(2, "0")}`, k = i - real.length + 1, p = Math.round(409 + k * ritmo + Math.sin(i * 1.3) * 7);
  return k <= 0 ? { date, value: real[i] } : k > chegaram ? { date } : { date, forecast: p, ranges: [[p - 6 - k * 3, p + 6 + k * 3]] };
});

export default function Exemplo() {
  const [chegaram, setChegaram] = useState(0), [ritmo, setRitmo] = useState(4);
  useEffect(() => {
    if (chegaram >= 14) return;
    const espera = setTimeout(() => setChegaram(n => n + 2), 350);
    return () => clearTimeout(espera);
  }, [chegaram]);
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <ForecastChart label="Conversas por dia" data={montar(chegaram, ritmo)} target={520} status={chegaram < 14 ? "refreshing" : "ready"} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <Button variant="secondary" onClick={() => setChegaram(0)}>Prever de novo</Button>
        <Button variant="secondary" onClick={() => setRitmo(r => (r === 4 ? -3 : 4))}>{ritmo === 4 ? "Simular queda" : "Simular alta"}</Button>
      </div>
    </div>
  );
}
