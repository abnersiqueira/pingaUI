// Todos os estados
import { Approval, Button, type ApprovalProps } from "pingaui";

const nada = () => {};
const base = { requestedBy: "Assistente de cobrança", reversible: true, confirmLabel: "Enviar lembrete", onApprove: nada, onDeny: nada, title: "Enviar lembrete para 3 clientes" };
const hoje = (h: number, min: number) => new Date(new Date().setHours(h, min, 0, 0));
const estados: Partial<ApprovalProps>[] = [
  { status: "waiting", expiresAt: new Date(Date.now() - 60_000), risk: "medium" },
  { status: "waiting", busy: true },
  { status: "waiting", error: "O WhatsApp está fora do ar. Nada foi enviado." },
  { status: "approved", decidedBy: "Marina Costa", decidedAt: hoje(9, 12), onUndo: nada, changes: [{ label: "Horário", before: "Agora", after: "Amanhã às 9:00" }] },
  { status: "denied", decidedBy: "Marina Costa", decidedAt: hoje(9, 14), decisionNote: "Motivo: a Padaria Aurora pagou ontem." },
  { status: "failed", decidedBy: "Marina Costa", decidedAt: hoje(9, 15), error: "Um dos três números não existe mais. Dois lembretes foram enviados.", actions: <Button size="sm" variant="secondary">Corrigir número</Button> },
  { status: "expired", decidedAt: hoje(9, 0) },
  { status: "superseded" },
  { status: "undone", decidedBy: "Marina Costa", decidedAt: hoje(9, 13) },
];

export default () => (
  <div style={{ width: "100%", maxWidth: 600, display: "grid", gap: 12 }}>
    {estados.map((estado, i) => <Approval key={i} {...base} status="waiting" {...estado} />)}
  </div>
);
