// Do contato ao fechamento
import { FunnelChart } from "pingaui";

const etapas = [
  { label: "Contatos", value: 4820 },
  { label: "Qualificados", value: 2940 },
  { label: "Propostas", value: 1510 },
  { label: "Fechados", value: 684 },
];

export default () => <FunnelChart style={{ width: "100%", maxWidth: 560 }} label="Do contato ao fechamento" stages={etapas} labels={{ summary: () => "dos contatos viram venda" }} />;
