// Ação sem volta: antes e depois, prazo, caixa para marcar e motivo obrigatório
import { Approval, type ApprovalStatus } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [status, setStatus] = useState<ApprovalStatus>("waiting");
  const [motivo, setMotivo] = useState<string>();
  const [prazo] = useState(() => new Date(Date.now() + 12 * 60_000));
  const [em, setEm] = useState<Date>();
  const decidir = async (novo: ApprovalStatus) => { await new Promise(pronto => setTimeout(pronto, 900)); setEm(new Date()); setStatus(novo); };
  return (
    <Approval
      style={{ width: "100%", maxWidth: 600 }}
      status={status}
      title="Unir 2 cadastros da Clínica Vértice"
      description="Os dois têm o mesmo CNPJ. O cadastro de 2023 fica, e o de 2025 é apagado."
      requestedBy="Assistente de cadastro" scope="2 cadastros e 14 conversas" risk="high" reversible={false} expiresAt={prazo}
      changes={[
        { label: "Endereço", before: "Rua das Palmeiras, 120, sala 3", after: "Rua das Palmeiras, 120, sala 8" },
        { label: "Telefone", before: null, after: "(11) 90000-0000" },
        { label: "Plano", before: "Essencial", after: "Profissional" },
        { label: "Cadastro de 2025", before: "Ativo", after: "" },
      ]}
      confirmation="Entendi que o cadastro de 2025 será apagado"
      confirmLabel="Unir cadastros" denyReason="required"
      onApprove={() => decidir("approved")}
      onDeny={texto => { setMotivo(texto); return decidir("denied"); }}
      decidedBy="Marina Costa" decidedAt={em} decisionNote={motivo}
    />
  );
}
