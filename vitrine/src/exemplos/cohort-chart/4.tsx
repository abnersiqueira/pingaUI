// Escolher uma célula
import { CohortChart, type Cohort, type CohortCell } from "pingaui";
import { useState } from "react";

const turmas: Cohort[] = [
  { label: "ago", size: 254, values: [254, 214, 193, 181, 174] },
  { label: "set", size: 312, values: [312, 251, 228, 210] },
  { label: "out", size: 298, values: [298, 229, 197] },
  { label: "nov", size: 345, values: [345, 290] },
  { label: "dez", size: 162, values: [162] },
];
export default function Exemplo() {
  const [celula, setCelula] = useState<CohortCell | null>(null);
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <CohortChart label="Clientes que ficaram" cohorts={turmas} onCellSelect={setCelula} selected={celula && { cohort: celula.cohortIndex, age: celula.age }} />
      <p style={{ margin: 0 }}>{celula ? `Abrir os ${celula.value} clientes de ${celula.cohort.label} que seguem no mês ${celula.age}` : "Escolha uma célula para ver os clientes"}</p>
    </div>
  );
}
