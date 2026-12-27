// Atendimento: cliente, IA e pessoa na mesma conversa
import { Badge, Conversation, type ConversationMessage } from "pingaui";

const em = (dias: number, hora: number, minuto: number) => { const d = new Date(); d.setDate(d.getDate() - dias); d.setHours(hora, minuto, 0, 0); return d; };
const cliente = { name: "Beatriz Lemos" }, robo = { name: "Assistente" }, ana = { name: "Ana Souza" };
const mensagens: ConversationMessage[] = [
  { id: "1", role: "user", author: cliente, createdAt: em(1, 16, 2), content: "Oi! Meu pedido 4471 ainda não chegou." },
  { id: "2", role: "assistant", author: robo, createdAt: em(1, 16, 2), content: "Oi, Beatriz! Ele saiu para entrega hoje e tem previsão até as 20h." },
  { id: "3", role: "user", author: cliente, createdAt: em(0, 9, 14), content: "Bom dia. Não veio ontem." },
  { id: "4", role: "user", author: cliente, createdAt: em(0, 9, 14), content: "Consigo trocar o endereço de entrega?" },
  { id: "5", role: "system", createdAt: em(0, 9, 15), content: "A IA passou a conversa para Ana Souza" },
  { id: "6", role: "operator", author: ana, createdAt: em(0, 9, 17), content: "Bom dia, Beatriz! Aqui é a Ana. Troco sim: me passa o endereço novo, por favor?" },
  { id: "7", role: "operator", author: ana, createdAt: em(0, 9, 18), content: "E desculpe pelo atraso.", status: "error" },
];

export default () => (
  <div style={{ height: 620 }}>
    <Conversation
      conversationId="4471" title="Beatriz Lemos" actions={<Badge>Pedido 4471</Badge>} messages={mensagens}
      ownRole="operator" sides={{ assistant: "end" }} variant="bubbles" avatars hasOlder={false} onEdit={() => {}} onResend={() => {}} search
    />
  </div>
);
