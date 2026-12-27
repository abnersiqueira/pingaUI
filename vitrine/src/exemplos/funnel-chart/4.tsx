// Doze etapas de um caso real: nomes longos, uma que cresce e uma em zero
import { FunnelChart } from "pingaui";

const etapas = [
  { label: "Anúncio visto", value: 18400 },
  { label: "Clique", value: 9100 },
  { label: "Conversa aberta", value: 9900 },
  { label: "Respondeu à primeira pergunta sobre o tamanho da equipe", value: 6200 },
  { label: "contato.importado.da.planilha.de.dezembro@exemplo.com.br", value: 5800 },
  { label: "Reunião marcada", value: 2100 },
  { label: "Reunião feita", value: 1650 },
  { label: "Proposta enviada", value: 1200 },
  { label: "Proposta aberta", value: 1199 },
  { label: "Aprovação do jurídico", value: 0 },
  { label: "Contrato assinado", value: 410 },
  { label: "Primeiro pagamento", value: 3 },
];

export default () => <FunnelChart style={{ width: "100%", maxWidth: 560 }} label="Do anúncio ao pagamento" stages={etapas} />;
