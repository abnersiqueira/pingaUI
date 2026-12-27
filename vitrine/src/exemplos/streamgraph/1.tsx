// Camadas que mudam ao longo do tempo
import { Streamgraph } from "pingaui";

export default () => <Streamgraph label="Canais" series={[{ key: "w", label: "WhatsApp" }, { key: "e", label: "E-mail" }]} data={["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"].map((d, i) => ({ key: d, label: d, values: { w: [30, 42, 51, 47, 60, 72][i], e: [22, 20, 25, 18, 16, 14][i] } }))} />;
