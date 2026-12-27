// Carregando, vazio e com erro
import { StatusGrid, type StatusGridStatus } from "pingaui";

const situacoes: StatusGridStatus[] = [{ id: "ia", label: "Com a IA" }];
export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 16, width: "100%" }}>
    <StatusGrid label="Carregando" statuses={situacoes} items={[]} status="loading" />
    <StatusGrid label="Sem conversas" statuses={situacoes} items={[]} />
    <StatusGrid label="Com erro" statuses={situacoes} items={[]} status="error" onRetry={() => {}} />
  </div>
);
