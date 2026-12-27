// Outra marca, forma e conteúdo de célula
import { CohortChart, PingaTheme, type Cohort } from "pingaui";
import type { CSSProperties } from "react";

const turmas: Cohort[] = [
  { label: "Semana 40", size: 82, values: [82, 51, 44, 40, 38, 37] },
  { label: "Semana 41", size: 96, values: [96, 66, 58, 51, 49] },
  { label: "Semana 42", size: 74, values: [74, 55, 47, 45] },
  { label: "Semana 43", size: 110, values: [110, 84, 78] },
  { label: "Semana 44", size: 103, values: [103, 81], partial: true },
];
const semana = { age: (n: number) => n ? `semana ${n}` : "entrada", size: "Alunos", axis: "Semanas desde a entrada", partial: "semana em andamento" };
const redonda = { "--g-cohort-cell-radius": "99px", "--g-cohort-cell-height": "38px", "--g-cohort-gap": "6px", "--g-cohort-row-gap": "6px" } as CSSProperties;

export default () => (
  <div style={{ display: "grid", gap: 16 }}>
    <PingaTheme accent="#c2410c" shape="round">
      <CohortChart label="Alunos que voltaram" cohorts={turmas} labels={semana} style={redonda} />
    </PingaTheme>
    <PingaTheme accent="green" shape="square">
      <CohortChart label="Alunos que voltaram, com a quantidade" cohorts={turmas} labels={semana} appearance="flat" viewToggle={false} colors={["#7a2e0e", "#d9c9a3", "#0f6b4f"]}
        style={{ "--g-cohort-gap": "1px", "--g-cohort-row-gap": "1px", "--g-cohort-cell-radius": "0px", "--g-cohort-cell-height": "46px" } as CSSProperties}
        renderCell={c => <><b>{Math.round((c.rate ?? 0) * 100)}%</b><br />{c.value}</>} />
    </PingaTheme>
  </div>
);
