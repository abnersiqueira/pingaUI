// 5.000 mensagens, com busca e histórico que carrega ao subir
import { Conversation, type ConversationMessage } from "pingaui";
import { useState } from "react";

const frases = ["Pode confirmar o endereço de entrega?", "O boleto foi pago hoje cedo e a baixa sai até amanhã.", "Troquei o produto e gerei a nota fiscal nova. A anterior foi cancelada, então pode ignorar o e-mail que chegou antes.", "Certo, obrigado!"];
const hoje = Date.now();
const gerar = (de: number, ate: number): ConversationMessage[] => Array.from({ length: ate - de }, (_, k) => {
  const i = de + k;
  return { id: `m${i}`, role: i % 2 ? "assistant" : "user", createdAt: hoje - (6000 - i) * 600_000, content: `${i}. ${frases[(i * 7) % 4]}` };
});

export default function Exemplo() {
  const [de, setDe] = useState(1000), [carregando, setCarregando] = useState(false), [mensagens, setMensagens] = useState(() => gerar(1000, 6000));
  const antigas = () => {
    setCarregando(true);
    setTimeout(() => { setMensagens(ms => [...gerar(de - 50, de), ...ms]); setDe(de - 50); setCarregando(false); }, 600);
  };
  return (
    <div style={{ height: 520 }}>
      <Conversation conversationId="longa" title="Histórico longo" messages={mensagens} hasOlder={de > 0} loadingOlder={carregando} onLoadOlder={antigas} />
    </div>
  );
}
