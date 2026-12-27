// Dividido por canal, e a etapa escolhida filtra o que está embaixo
import { FunnelChart } from "pingaui";
import { useState } from "react";

const canais = ["WhatsApp", "Site", "Instagram"];
const etapas = [
  { id: "contato", label: "Contatos", value: [2400, 1500, 920] },
  { id: "qualificado", label: "Qualificados", value: [1690, 860, 390] },
  { id: "proposta", label: "Propostas", value: [980, 410, 120] },
  { id: "fechado", label: "Fechados", value: [476, 172, 36] },
];

export default function Exemplo() {
  const [etapa, setEtapa] = useState<string | null>("proposta");
  const nome = etapas.find(e => e.id === etapa)?.label;
  return (
    <div style={{ width: "100%", maxWidth: 640, display: "grid", gap: 12 }}>
      <FunnelChart
        label="Vendas por canal" stages={etapas} segments={canais}
        selectedStage={etapa} onStageSelect={e => setEtapa(e.id === etapa ? null : e.id!)}
      />
      <p style={{ margin: 0, color: "var(--g-muted)", fontSize: 13 }}>{nome ? `Mostrando os clientes em ${nome}. Escolha de novo para ver todos.` : "Mostrando os clientes de todas as etapas."}</p>
    </div>
  );
}
