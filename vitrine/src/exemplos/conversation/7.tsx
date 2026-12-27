// Trilho de momentos, e as barras de vidro ou presas
import { Conversation, MessageInput, SegmentedControl, type ConversationMessage, type ConversationMoment } from "pingaui";
import { useState } from "react";

const agora = Date.now();
const falas = ["Meu pedido 4471 ainda não chegou.", "Ele saiu para entrega hoje cedo e tem previsão até as 20h. Se ninguém estiver em casa, a transportadora tenta de novo no dia seguinte, sem custo.", "Consigo trocar o endereço?", "Consegue sim, enquanto o pacote não sai do centro de distribuição. Me passe a rua, o número e o CEP."];
const mensagens: ConversationMessage[] = Array.from({ length: 240 }, (_, i) => ({ id: `m${i}`, role: i % 2 ? (i > 150 ? "operator" : "assistant") : "user", createdAt: agora - (240 - i) * 900_000, content: falas[i % 4]! }));
// Fora do componente: as marcas só são refeitas quando a lista muda.
const momentos: ConversationMoment[] = [
  { id: "arquivo", messageId: "m22", kind: "file", label: "comprovante-pix.pdf" },
  { id: "pessoa", messageId: "m151", kind: "handoff", label: "A IA passou para Ana Souza" },
  { id: "nota", messageId: "m153", kind: "note", label: "Nota: cliente pediu urgência" },
  { id: "aprovar", messageId: "m190", kind: "approval", label: "Reembolso espera aprovação" },
  { id: "novas", messageId: "m236", kind: "unread", label: "3 não lidas" },
];

export default function Exemplo() {
  const [barras, setBarras] = useState<"floating" | "docked">("floating");
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <SegmentedControl label="Barras" options={[{ value: "floating", label: "De vidro" }, { value: "docked", label: "Presas" }]} value={barras} onValueChange={v => setBarras(v as typeof barras)} />
      <div style={{ height: 560 }}>
        <Conversation conversationId="4471" title="Beatriz Lemos" messages={mensagens} moments={momentos} ownRole="operator" chrome={barras} composer={<MessageInput onSend={() => {}} />} />
      </div>
    </div>
  );
}
