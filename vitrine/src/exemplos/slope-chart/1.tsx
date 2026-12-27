// Mudança entre dois momentos
import { SlopeChart } from "pingaui";

export default () => <SlopeChart label="Atendimentos por setor" startLabel="Nov" endLabel="Dez" data={[{ key: "s", label: "Suporte", start: 320, end: 410 }, { key: "v", label: "Vendas", start: 280, end: 260 }, { key: "f", label: "Financeiro", start: 120, end: 190 }]} />;
