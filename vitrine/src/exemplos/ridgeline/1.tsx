// Distribuições comparadas, uma por linha
import { Ridgeline } from "pingaui";

export default () => <Ridgeline label="Tempo de resposta" unit="min" series={[{ id: "s", label: "Suporte", values: [2, 3, 3, 4, 5, 5, 6, 8] }, { id: "v", label: "Vendas", values: [5, 6, 8, 9, 9, 11, 12, 15] }]} />;
