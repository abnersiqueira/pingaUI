// Vários pedidos, um por vez
import { Approval, Button } from "pingaui";
import { useState } from "react";

const pedidos = [
  { id: "p1", title: "Dar 10% de desconto à Padaria Aurora", acao: "Dar desconto", descricao: "O cliente pediu para cancelar por causa do preço.", campo: { label: "Mensalidade", before: "R$ 248,00", after: "R$ 223,20" } },
  { id: "p2", title: "Remarcar a visita à Autopeças Norte", acao: "Remarcar visita", descricao: "O técnico está doente hoje.", campo: { label: "Visita", before: "26/12 às 15:00", after: "28/12 às 15:00" } },
  { id: "p3", title: "Passar a Clínica Vértice para o time de entregas", acao: "Passar conversa", descricao: "A dúvida é sobre um pedido atrasado.", campo: { label: "Responsável", before: "Assistente", after: "Time de entregas" } },
];

export default function Exemplo() {
  const [feitos, setFeitos] = useState(0);
  const pedido = pedidos[feitos];
  const seguir = async () => { await new Promise(pronto => setTimeout(pronto, 500)); setFeitos(n => n + 1); };
  if (!pedido) return <Button variant="secondary" autoFocus onClick={() => setFeitos(0)}>Tudo decidido. Ver de novo</Button>;
  return (
    <Approval
      style={{ width: "100%", maxWidth: 600 }}
      requestId={pedido.id} status="waiting" title={pedido.title} description={pedido.descricao} meta={`${feitos + 1} de ${pedidos.length}`}
      requestedBy="Assistente de atendimento" reversible changes={[pedido.campo]}
      confirmLabel={pedido.acao} onApprove={seguir} onDeny={seguir}
    />
  );
}
