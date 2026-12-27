// Com outra marca, trecho reto e funil em pé
import { Badge, FunnelChart, PingaTheme } from "pingaui";
import type { CSSProperties } from "react";

const etapas = [
  { label: "Orçamentos", value: 184000 },
  { label: "Aprovados", value: 121500 },
  { label: "Faturados", value: 98200 },
];
const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
const medidas = { width: "100%", maxWidth: 420, "--g-chart-value-size": "34px", "--g-funnel-chart-value": "18px", "--g-funnel-chart-names": "1fr" } as CSSProperties;

export default () => (
  <PingaTheme accent="#e2572b" shape={4}>
    <FunnelChart
      appearance="flat" style={medidas} height={260} label="Oficina em dezembro" stages={etapas} orientation="vertical" curve="straight"
      colors={["#e2572b", "#f2a65a"]} formatValue={v => reais.format(v)} tableToggle={false} actions={<Badge>Meta: 60%</Badge>}
      labels={{ biggestLoss: "Onde mais se perde", lost: v => `${v} ficaram pelo caminho` }}
    />
  </PingaTheme>
);
