// Conversa com IA: envie, pare e tente de novo
import { Conversation, MessageInput, type ConversationMessage } from "pingaui";
import { useEffect, useRef, useState } from "react";

const inicio: ConversationMessage[] = [
  { id: "p1", role: "user", createdAt: new Date(), content: "Quem está com a mensalidade atrasada e quanto falta receber?" },
  { id: "r1", role: "assistant", createdAt: new Date(), content: "Três clientes estão em atraso e falta receber R$ 5.320 no total. Nenhum deles pagou hoje. A Padaria Aurora é a mais antiga: venceu há 12 dias." },
];
const resposta = "Esta é uma resposta de exemplo, porque aqui não há IA ligada. No produto, o texto chega do seu servidor, e só esta mensagem é redesenhada enquanto você continua digitando.";

export default function Exemplo() {
  const [mensagens, setMensagens] = useState(inicio);
  const relogio = useRef<ReturnType<typeof setInterval>>(undefined), respondendo = mensagens.at(-1)?.status === "running";
  useEffect(() => () => clearInterval(relogio.current), []);

  const mudar = (id: string, novo: (m: ConversationMessage) => Partial<ConversationMessage>) => setMensagens(ms => ms.map(m => (m.id === id ? { ...m, ...novo(m) } : m)));
  const responder = (id: string) => {
    const palavras = resposta.split(" ");
    let n = 0;
    clearInterval(relogio.current);
    relogio.current = setInterval(() => {
      n++;
      if (n >= palavras.length) clearInterval(relogio.current);
      mudar(id, () => ({ content: palavras.slice(0, n).join(" "), status: n < palavras.length ? "running" : "success" }));
    }, 90);
  };
  const enviar = (texto: string) => {
    const id = `r${mensagens.length}`;
    setMensagens(ms => [...ms, { id: `p${ms.length}`, role: "user", createdAt: new Date(), content: texto }, { id, role: "assistant", createdAt: new Date(), content: "", status: "running" }]);
    responder(id);
  };
  const parar = () => { clearInterval(relogio.current); mudar(mensagens.at(-1)!.id, () => ({ status: "cancelled" })); };

  return (
    <div style={{ height: 560 }}>
      <Conversation
        conversationId="cobrancas" title="Cobranças de dezembro" messages={mensagens}
        onEdit={(id, content) => mudar(id, () => ({ content }))}
        onRegenerate={id => { mudar(id, () => ({ content: "", status: "running" })); responder(id); }}
        onFeedback={(id, feedback) => mudar(id, () => ({ feedback }))}
        composer={<MessageInput placeholder="Pergunte ou peça uma ação" onSend={m => enviar(m.text)} responding={respondendo} onStop={parar} />}
      />
    </div>
  );
}
