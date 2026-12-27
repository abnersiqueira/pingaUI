// Receita: em porcentagem ou em reais, e pode passar de 100%
import { CohortChart, SegmentedControl, type Cohort } from "pingaui";
import { useState } from "react";

const turmas: Cohort[] = [
  { label: "1º tri 25", size: 48_200, values: [48_200, 46_900, 49_800, 53_100, 57_400, 61_200, 63_900] },
  { label: "2º tri 25", size: 52_600, values: [52_600, 50_100, 51_300, 55_800, 58_200, 60_700] },
  { label: "3º tri 25", size: 61_000, values: [61_000, 55_400, 54_900, 56_700, 58_100] },
  { label: "4º tri 25", size: 57_300, values: [57_300, 56_800, 60_400, 64_500] },
  { label: "1º tri 26", size: 66_100, values: [66_100, 65_700, 70_900] },
  { label: "2º tri 26", size: 71_800, values: [71_800, 72_400] },
  { label: "3º tri 26", size: 34_500, values: [34_500], partial: true },
];
const mil = (v: number) => `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;

export default function Exemplo() {
  const [modo, setModo] = useState("absolute");
  return (
    <CohortChart
      label="Receita que ficou, por trimestre de entrada" cohorts={turmas} mode={modo as "absolute"} formatValue={mil}
      labels={{ size: "R$", axis: "Trimestres desde a entrada", age: n => n ? `trimestre ${n}` : "entrada", partial: "trimestre em andamento" }}
      actions={<SegmentedControl label="Medida" value={modo} onValueChange={setModo} options={[{ value: "absolute", label: "R$" }, { value: "percent", label: "%" }]} />}
    />
  );
}
