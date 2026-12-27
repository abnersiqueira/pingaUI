// Cinco camadas, com ligação que pula etapa: no celular, o fluxo desce
import { SankeyChart } from "pingaui";

const nodes = [
  { id: "anuncio", label: "Anúncio no Instagram com cupom de fim de ano" }, { id: "indicacao", label: "Indicação" },
  { id: "bot", label: "Triagem" }, { id: "vendas", label: "Vendas" }, { id: "suporte", label: "Suporte" },
  { id: "proposta", label: "Proposta" }, { id: "fechou", label: "Fechou" }, { id: "perdeu", label: "Perdeu" },
];
const links = [
  { source: "anuncio", target: "bot", value: 420 }, { source: "indicacao", target: "bot", value: 90 }, { source: "indicacao", target: "vendas", value: 130 },
  { source: "bot", target: "vendas", value: 310 }, { source: "bot", target: "suporte", value: 120 }, { source: "bot", target: "perdeu", value: 80 },
  { source: "vendas", target: "proposta", value: 290 }, { source: "vendas", target: "perdeu", value: 150 }, { source: "suporte", target: "proposta", value: 40 }, { source: "suporte", target: "perdeu", value: 80 },
  { source: "proposta", target: "fechou", value: 210 }, { source: "proposta", target: "perdeu", value: 120 },
];

export default () => <SankeyChart label="Do primeiro contato ao fechamento" unit="contatos" nodes={nodes} links={links} height={340} defaultSelected={{ node: "indicacao" }} />;
