// O que mudou a receita recorrente no mês
import { WaterfallChart } from "pingaui";

// Valores fictícios, em milhares.
const receita = [
  { id: "nov", label: "Novembro", value: 48, total: true },
  { id: "novas", label: "Novas", value: 21.4, detail: "31 clientes novos" },
  { id: "expansao", label: "Expansão", value: 9.2, detail: "quem aumentou o plano" },
  { id: "reducao", label: "Redução", value: -4.1, detail: "quem reduziu o plano" },
  { id: "saidas", label: "Saídas", value: -7.6, detail: "quem cancelou" },
  { id: "dez", label: "Dezembro", total: true },
];
const milhar = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default () => <WaterfallChart label="Receita recorrente" steps={receita} formatValue={v => `R$ ${milhar(v)} mil`} formatLabel={milhar} />;
