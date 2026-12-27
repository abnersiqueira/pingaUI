// Doze turmas, com o mês atual ainda em andamento
import { CohortChart, type Cohort } from "pingaui";

const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const entraram = [184, 201, 176, 240, 228, 263, 291, 254, 312, 298, 345, 162];
// Quem entrou depois de junho fica mais: a tela de boas-vindas mudou.
const turmas: Cohort[] = meses.map((label, i) => ({
  label, size: entraram[i]!, partial: true,
  values: Array.from({ length: 12 - i }, (_, j) => Math.round(entraram[i]! * (j ? (i > 5 ? 0.6 : 0.46) + 0.38 * Math.exp(-j / (2.4 + (i % 3) * 0.5)) : 1))),
}));
export default () => <CohortChart label="Clientes que ficaram" cohorts={turmas} />;
