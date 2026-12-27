// Todos os estados: turma vazia, dado que falta, carregando, sem dados e erro
import { CohortChart, type Cohort } from "pingaui";

const turmas: Cohort[] = [
  { label: "out", size: 120, values: [120, 96, null, 80] },
  { label: "nov", size: 0, values: [0, 0, 0] },
  { label: "dez, campanha de volta às aulas", size: 88, values: [88, 71], partial: true },
];
export default () => (
  <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 380px), 1fr))" }}>
    <CohortChart label="Com falhas nos dados" cohorts={turmas} />
    <CohortChart label="Atualizando" cohorts={turmas.slice(0, 1)} status="refreshing" />
    <CohortChart label="Carregando" cohorts={[]} status="loading" />
    <CohortChart label="Sem dados" cohorts={[]} />
    <CohortChart label="Com erro" cohorts={[]} status="error" onRetry={() => {}} />
  </div>
);
