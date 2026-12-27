// Atendimento: rascunho por conversa, nota interna e janela encerrada
import { Button, MessageInput, type MessageDraft } from "pingaui";
import { useState } from "react";

const conversas = [
  { id: "ana", nome: "Ana Souza" },
  { id: "bia", nome: "Bia Castro" },
  { id: "caio", nome: "Caio Neves", encerrada: true },
];

export default function Exemplo() {
  const [atual, setAtual] = useState("ana"), [modo, setModo] = useState<"reply" | "note">("reply"), [aviso, setAviso] = useState("");
  // No sistema, guarde no servidor: o rascunho pode ter dado de cliente.
  const [rascunhos, setRascunhos] = useState<Record<string, MessageDraft>>({
    bia: { text: "Oi, Bia! Seguem os dados para o pagamento:\n\nBanco 000\nAgência 0001\nConta 12345-6\nValor: R$ 1.950,00", mentions: [], attachments: [{ id: "1", name: "boleto-dezembro.pdf", ref: "a1" }] },
  });
  const conversa = conversas.find(c => c.id === atual)!;
  return (
    <div style={{ width: "100%", maxWidth: 600, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
      <div role="group" aria-label="Conversas" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {conversas.map(c => <Button key={c.id} size="sm" variant={c.id === atual ? "soft" : "secondary"} aria-pressed={c.id === atual} onClick={() => { setAtual(c.id); setModo("reply"); }}>{c.nome}</Button>)}
      </div>
      {/* A key troca texto, anexos e o desfazer de uma vez. O que estava subindo é cancelado. */}
      <MessageInput
        key={atual} defaultValue={rascunhos[atual]} onDraftChange={r => setRascunhos(t => ({ ...t, [atual]: r }))}
        placeholder={modo === "reply" ? `Mensagem para ${conversa.nome}` : undefined}
        mode={modo} onModeChange={setModo}
        closed={conversa.encerrada ? { reason: "Passaram 24 horas da última mensagem. Agora, só um modelo aprovado.", actionLabel: "Usar modelo", onAction: () => setAviso("Aqui abriria a lista de modelos.") } : undefined}
        onSend={() => setAviso(modo === "note" ? "Nota salva." : `Enviada para ${conversa.nome}.`)}
        onUpload={async () => "a2"}
      />
      <p style={{ margin: 0, minHeight: 20, color: "var(--g-muted)", fontSize: 13 }}>{aviso}</p>
    </div>
  );
}
