// Valor em um arco, com faixas
import { Gauge } from "pingaui";

export default () => <Gauge label="Satisfação" value={82} thresholds={[{ from: 0, tone: "danger", label: "Baixa" }, { from: 70, tone: "success", label: "Boa" }]} />;
