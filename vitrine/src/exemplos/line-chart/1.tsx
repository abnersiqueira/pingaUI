// Linhas ao longo do tempo, com leitura pelo teclado
import { LineChart } from "pingaui";

export default () => <LineChart label="Conversas" series={[{ key: "novas", label: "Novas", area: true }, { key: "resolvidas", label: "Resolvidas" }]} data={["Seg", "Ter", "Qua", "Qui", "Sex"].map((d, i) => ({ key: d, label: d, values: { novas: [32, 41, 38, 52, 47][i], resolvidas: [28, 36, 40, 45, 49][i] } }))} />;
