// 36 turmas por 36 meses: rola só dentro do gráfico
import { CohortChart, type Cohort } from "pingaui";

const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const turmas: Cohort[] = Array.from({ length: 36 }, (_, i) => {
  const size = 150 + (i * 37) % 120 + i * 6;
  return { label: `${meses[i % 12]} ${24 + Math.floor(i / 12)}`, size, partial: true, values: Array.from({ length: 36 - i }, (_, j) => Math.round(size * (j ? 0.3 + i * 0.006 + 0.5 * Math.exp(-j / 7) : 1))) };
});
export default () => <CohortChart label="Clientes que ficaram em três anos" cohorts={turmas} />;
