// Somar sem erro de arredondamento
import { MoneyField, formatMoney } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [plano, setPlano] = useState<number | null>(10);
  const [extra, setExtra] = useState<number | null>(20);
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <MoneyField label="Plano" defaultValue={0.1} onValueChange={(_, { cents }) => setPlano(cents)} />
      <MoneyField label="Extra" defaultValue={0.2} onValueChange={(_, { cents }) => setExtra(cents)} />
      <span>Total: <strong>{formatMoney(((plano ?? 0) + (extra ?? 0)) / 100)}</strong></span>
    </div>
  );
}
