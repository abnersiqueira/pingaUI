// Do canal ao desfecho: aponte um nó ou uma faixa
import { SankeyChart } from "pingaui";

const nodes = [
  { id: "whatsapp", label: "WhatsApp" }, { id: "site", label: "Site" }, { id: "instagram", label: "Instagram" }, { id: "telefone", label: "Telefone" },
  { id: "ia", label: "IA" }, { id: "pessoas", label: "Pessoas" },
  { id: "resolvidas", label: "Resolvidas" }, { id: "abertas", label: "Em aberto" }, { id: "desistiram", label: "Desistiram" },
];
const links = [
  { source: "whatsapp", target: "ia", value: 1310 }, { source: "whatsapp", target: "pessoas", value: 530 },
  { source: "site", target: "ia", value: 690 }, { source: "site", target: "pessoas", value: 230 },
  { source: "instagram", target: "ia", value: 340 }, { source: "instagram", target: "pessoas", value: 270 },
  { source: "telefone", target: "ia", value: 60 }, { source: "telefone", target: "pessoas", value: 370 },
  { source: "ia", target: "resolvidas", value: 1980 }, { source: "ia", target: "abertas", value: 180 }, { source: "ia", target: "desistiram", value: 240 },
  { source: "pessoas", target: "resolvidas", value: 1120 }, { source: "pessoas", target: "abertas", value: 190 }, { source: "pessoas", target: "desistiram", value: 90 },
];

export default () => (
  <SankeyChart label="Caminho das conversas em dezembro" unit="conversas" nodes={nodes} links={links} order="data"
    summary="A IA atendeu 63% e resolveu 83% das que atendeu" colors={{ ia: "var(--pinga-series-1)", pessoas: "var(--pinga-series-3)" }} />
);
