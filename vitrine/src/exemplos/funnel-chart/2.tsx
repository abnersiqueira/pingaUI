// Comparado com o trimestre anterior
import { FunnelChart } from "pingaui";

const etapas = [
  { label: "Visitas", value: 9200, previous: 8100 },
  { label: "Cadastros", value: 5100, previous: 5600 },
  { label: "Testes", value: 2350, previous: 2900 },
  { label: "Assinaturas", value: 1240, previous: 980 },
];

export default () => (
  <FunnelChart style={{ width: "100%", maxWidth: 640 }} label="Da visita à assinatura" stages={etapas} lossBy="rate" labels={{ current: "4.º trimestre", previous: "3.º trimestre" }} />
);
