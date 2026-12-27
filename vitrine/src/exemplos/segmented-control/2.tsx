// No toque, segure e arraste: a opção sob o dedo aparece acima dele
import { SegmentedControl } from "pingaui";
import { useState } from "react";

const periodos = [{ value: "dia", label: "Dia" }, { value: "semana", label: "Semana" }, { value: "mes", label: "Mês" }, { value: "ano", label: "Ano" }];
const vendas: Record<string, string> = { dia: "R$ 1.840", semana: "R$ 12.310", mes: "R$ 48.920", ano: "R$ 517.400" };

export default function Exemplo() {
  const [periodo, setPeriodo] = useState("semana");
  return (
    <div style={{ display: "grid", gap: 16, color: "var(--g-text)", font: "400 14px/1.45 var(--g-font)" }}>
      <SegmentedControl fullWidth label="Período" value={periodo} onValueChange={setPeriodo} options={periodos} />
      <p style={{ margin: 0 }}><strong style={{ display: "block", fontSize: 24, fontWeight: 600, letterSpacing: "-.02em" }}>{vendas[periodo]}</strong>vendidos no período</p>
      <p style={{ margin: 0, color: "var(--g-muted)", fontSize: 13 }}>Solte sobre a opção para escolher. Para desistir, leve o dedo para fora. Um toque rápido, o mouse e o teclado continuam iguais.</p>
    </div>
  );
}
