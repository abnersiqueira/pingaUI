// Partes de um total em quadradinhos
import { WaffleChart } from "pingaui";

export default () => <WaffleChart label="Situação" data={[{ key: "r", label: "Resolvidas", value: 72 }, { key: "a", label: "Abertas", value: 20 }, { key: "p", label: "Pausadas", value: 8 }]} />;
