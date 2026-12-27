// Com outra marca, forma e confirmação de segurar
import { Approval, Button, PingaTheme, HoldToConfirm, type ApprovalStatus } from "pingaui";
import { Send } from "lucide-react";
import { useState, type CSSProperties } from "react";

const medidas = { width: "100%", maxWidth: 480, "--g-approval-padding": "24px", "--g-approval-title-size": "20px", "--g-approval-button-radius": "4px" } as CSSProperties;

export default function Exemplo() {
  const [status, setStatus] = useState<ApprovalStatus>("waiting");
  const decidir = async (novo: ApprovalStatus) => { await new Promise(pronto => setTimeout(pronto, 600)); setStatus(novo); };
  return (
    <PingaTheme accent="#e2572b" shape={4}>
      <Approval
        appearance="flat" style={medidas} status={status} title="Publicar o cardápio de verão" requestedBy="Assistente do cardápio"
        scope="6 lojas" reversible={false} confirmLabel="publicar" decidedBy="Rui" denyReason="none"
        changes={[{ label: "Suco de caju", before: "R$ 9,00", after: "R$ 11,00" }, { label: "Salada", before: "R$ 24,00", after: "R$ 22,00" }]}
        renderApprove={({ approve, label, busy }) => <HoldToConfirm label={`Segure para ${label}`} confirmedLabel="Publicando" confirmed={busy} onConfirm={approve} icon={<Send size={16} aria-hidden="true" />} />}
        onApprove={() => decidir("approved")} onDeny={() => decidir("denied")}
        labels={{ deny: "Agora não", approved: "Publicado", denied: "Ficou para depois" }}
        actions={status === "waiting" ? <Button variant="ghost">Ver prévia</Button> : <Button variant="ghost" onClick={() => setStatus("waiting")}>Recomeçar</Button>}
      />
    </PingaTheme>
  );
}
