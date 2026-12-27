// Em R$, mudando
import { Button, MetricCard, formatMoney } from "pingaui";
import { useState } from "react";

const valores = [950, 1950, 1890.5];

export default function Exemplo() {
  const [i, setI] = useState(0);
  return (
    <div style={{ display: "grid", gap: 16, width: 280 }}>
      <MetricCard label="Faturamento" value={valores[i]} format={formatMoney} context="hoje" />
      <Button variant="secondary" onClick={() => setI((i + 1) % valores.length)}>Mudar valor</Button>
    </div>
  );
}
