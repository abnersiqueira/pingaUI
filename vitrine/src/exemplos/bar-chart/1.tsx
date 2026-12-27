// Barras com média e leitura por categoria
import { BarChart } from "pingaui";

export default () => <BarChart label="Atendimentos" period="Esta semana" data={["Seg", "Ter", "Qua", "Qui", "Sex"].map((d, i) => ({ key: d, label: d, value: [32, 41, 38, 52, 47][i]! }))} />;
