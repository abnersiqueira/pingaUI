// Todos os estados
import { Conversation, type ConversationMessage, type ConversationProps } from "pingaui";

const agora = new Date(), nada = () => {};
const situacoes: ConversationMessage[] = [
  { id: "1", role: "user", createdAt: agora, content: "Mande o relatório", status: "error" },
  { id: "2", role: "assistant", createdAt: agora, content: "O relatório de dezembro fechou com", status: "interrupted" },
  { id: "3", role: "assistant", createdAt: agora, content: "Aqui vai a lista completa, cliente por cliente:", status: "truncated" },
  { id: "4", role: "assistant", createdAt: agora, content: "Vou começar pelo", status: "cancelled" },
  { id: "5", role: "assistant", createdAt: agora, content: "", status: "error" },
  { id: "6", role: "user", createdAt: agora, content: "Resuma em uma linha", status: "pending" },
  { id: "7", role: "assistant", createdAt: agora, content: "Dezembro fechou 8% acima", status: "running" },
];
const casos: [string, number, Partial<ConversationProps>][] = [
  ["Situação de cada mensagem", 640, { messages: situacoes, onResend: nada, onRegenerate: nada, onContinue: nada }],
  ["Vazia", 200, { messages: [] }],
  ["Carregando", 240, { messages: [], loading: true }],
  ["Erro ao abrir", 200, { messages: [], error: "500", onRetry: nada }],
  ["Erro só nas antigas, e ao atualizar", 300, { messages: situacoes.slice(5, 6), hasOlder: true, olderError: "500", onLoadOlder: nada, error: "500", onRetry: nada }],
];

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 20 }}>
    {casos.map(([nome, altura, props]) => <div key={nome} style={{ height: altura }}><Conversation conversationId={nome} label={nome} title={nome} messages={[]} {...props} /></div>)}
  </div>
);
