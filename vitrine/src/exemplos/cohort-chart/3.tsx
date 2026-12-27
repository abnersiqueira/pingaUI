// Curvas: turmas comparadas na mesma idade
import { CohortChart, type Cohort } from "pingaui";

const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out"];
const turmas: Cohort[] = meses.map((label, i) => ({
  label, size: 200 + i * 15, partial: true,
  values: Array.from({ length: 10 - i }, (_, j) => Math.round((200 + i * 15) * (j ? 0.4 + i * 0.03 + (0.42 - i * 0.02) * Math.exp(-j / 2.6) + 0.015 * Math.sin(i * 3 + j) : 1))),
}));
export default () => <CohortChart label="Clientes que ficaram" cohorts={turmas} defaultView="curves" height={300} />;
