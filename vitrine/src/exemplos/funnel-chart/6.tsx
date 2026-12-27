// Todos os estados
import { FunnelChart, type FunnelChartProps } from "pingaui";

const etapas = [{ label: "Contatos", value: 820 }, { label: "Propostas", value: 310 }, { label: "Fechados", value: 96 }];
const estados: Partial<FunnelChartProps>[] = [
  { label: "Carregando", status: "loading" },
  { label: "Atualizando", status: "refreshing" },
  { label: "Sem dados", stages: [] },
  { label: "Com erro", status: "error", onRetry: () => {} },
  { label: "Primeira etapa em zero", stages: [{ label: "Contatos", value: 0 }, { label: "Propostas", value: 310 }, { label: "Fechados", value: 96 }] },
  { label: "Etapa que cresce", stages: [{ label: "Contatos", value: 310 }, { label: "Propostas", value: 820 }, { label: "Fechados", value: 96 }] },
];

export default () => (
  <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: 12 }}>
    {estados.map(e => <FunnelChart key={e.label} label="" stages={etapas} height={180} {...e} />)}
  </div>
);
