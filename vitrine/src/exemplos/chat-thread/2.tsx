// Atendimento com histórico carregado aos poucos
import { Button, ChatThread, type ChatMessage } from "pingaui";
import { useState } from "react";

const pessoas = [{ id: "eu", name: "Você" }, { id: "ana", name: "Ana Souza" }];
const conversa = (de: number, ate: number): ChatMessage[] => Array.from({ length: ate - de }, (_, k) => {
  const n = de + k;
  return { id: `m${n}`, authorId: n % 3 ? "ana" : "eu", text: `Mensagem ${n}`, createdAt: Date.UTC(2026, 11, 23, 12, n) };
});

export default function Exemplo() {
  const [inicio, setInicio] = useState(40);
  const [novas, setNovas] = useState<ChatMessage[]>([]);
  return (
    <div style={{ display: "grid", gap: 12, width: "100%" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <Button size="sm" variant="secondary" disabled={inicio === 0} onClick={() => setInicio(n => n - 20)}>Carregar anteriores</Button>
        <Button size="sm" variant="secondary" onClick={() => setNovas(l => [...l, { id: `n${l.length}`, authorId: "ana", text: `Nova ${l.length + 1}`, createdAt: Date.UTC(2026, 11, 23, 14, l.length) }])}>Receber mensagem</Button>
      </div>
      <div style={{ height: 420 }}>
        <ChatThread currentUserId="eu" participants={pessoas} messages={[...conversa(inicio, 60), ...novas]}
          onSend={d => setNovas(l => [...l, { id: `n${l.length}`, authorId: "eu", text: d.text, createdAt: Date.now() }])} />
      </div>
    </div>
  );
}
