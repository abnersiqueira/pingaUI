// Com variação
import { MetricCard } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, width: "100%" }}>
      <MetricCard label="Conversas" value={1284} context="nos últimos 7 dias" change="+12%" changeTone="success" />
      <MetricCard label="Cancelamentos" value={18} context="nos últimos 7 dias" change="+3" changeTone="danger" />
    </div>
  );
}
