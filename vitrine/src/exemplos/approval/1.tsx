// Lembrete de cobrança, com ajuste antes de enviar
import { Approval, ChipGroup, type ApprovalStatus } from "pingaui";
import { useState } from "react";

const clientes = ["Padaria Aurora", "Clínica Vértice", "Autopeças Norte"];
const servidor = () => new Promise(pronto => setTimeout(pronto, 900));

export default function Exemplo() {
  const [status, setStatus] = useState<ApprovalStatus>("waiting");
  const [quem, setQuem] = useState(clientes);
  const [mensagem, setMensagem] = useState("Olá! Sua mensalidade de dezembro está em aberto. Posso mandar o boleto atualizado por aqui?");
  const [decisao, setDecisao] = useState<{ em: Date; motivo?: string }>();
  const total = quem.length === 1 ? "1 cliente" : `${quem.length} clientes`;

  const decidir = async (novo: ApprovalStatus, motivo?: string) => {
    await servidor();
    setDecisao({ em: new Date(), motivo });
    setStatus(novo);
  };

  return (
    <Approval
      style={{ width: "100%", maxWidth: 600 }}
      status={status}
      title={status === "approved" ? `Lembrete para ${total}` : "Enviar lembrete pelo WhatsApp?"}
      description="Nada foi enviado ainda. Escolha quem recebe e ajuste o texto se quiser."
      requestedBy="Assistente de cobrança"
      reversible="Dá para desfazer por 10 s"
      confirmLabel={quem.length ? `Enviar para ${total}` : "Enviar"}
      blockedReason={quem.length ? undefined : "Escolha pelo menos um cliente."}
      changes={[{ id: "mensagem", label: "Texto do lembrete", after: mensagem, editable: true }]}
      onApprove={({ edits }) => { setMensagem(edits.mensagem ?? mensagem); return decidir("approved"); }}
      onDeny={motivo => decidir("denied", motivo)}
      decidedBy="você" decidedAt={decisao?.em} decisionNote={decisao?.motivo}
      onUndo={async () => { await servidor(); setStatus("waiting"); }}
      undoUntil={decisao && new Date(decisao.em.getTime() + 10_000)}
      labels={{ deny: "Não enviar" }}
    >
      <ChipGroup label="Quem recebe" multiple options={clientes.map(c => ({ value: c, label: c }))} value={quem} onValueChange={setQuem} />
    </Approval>
  );
}
