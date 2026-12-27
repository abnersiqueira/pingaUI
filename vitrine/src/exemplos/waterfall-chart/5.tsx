// Todos os estados à vista
import { WaterfallChart } from "pingaui";

const zero = [
  { id: "a", label: "Início", value: 12, total: true }, { id: "b", label: "Despesas", value: -31 }, { id: "c", label: "Subtotal", total: true }, { id: "d", label: "Multa", value: -0.02 },
  { id: "e", label: "Ajuste", value: 0 }, { id: "f", label: "Aporte", value: 26 }, { id: "g", label: "A conferir", value: null }, { id: "h", label: "Fim", total: true },
];
const muitas = Array.from({ length: 24 }, (_, i) => ({ id: `${i}`, label: i ? `Semana ${i}` : "Início", total: i === 0 || i === 23, value: i === 0 ? 40 : i === 23 ? undefined : [6, -3, 4, -5, 2][i % 5] }));
const comuns = { steps: [], height: 160 };

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 16 }}>
    <WaterfallChart label="Passa por baixo de zero" steps={zero} />
    <WaterfallChart label="Deitado, com uma parte escolhida" steps={zero} orientation="horizontal" defaultSelectedId="f" />
    <WaterfallChart label="24 partes em pé: rola de lado" steps={muitas} orientation="vertical" />
    <WaterfallChart label="Dívida, com o eixo cortado" baseline="auto" steps={[{ id: "a", label: "Janeiro", value: -900, total: true }, { id: "b", label: "Pagamentos", value: 42 }, { id: "c", label: "Juros", value: -18 }, { id: "d", label: "Junho", total: true }]} />
    <WaterfallChart label="Atualizando" status="refreshing" steps={zero.slice(0, 3)} height={160} />
    <WaterfallChart label="Carregando" status="loading" {...comuns} />
    <WaterfallChart label="Vazio" {...comuns} />
    <WaterfallChart label="Erro" status="error" onRetry={() => {}} {...comuns} />
  </div>
);
