// Outra marca: cor, forma, larguras e partes
import { Conversation, PingaTheme, type ConversationMessage } from "pingaui";

const mensagens: ConversationMessage[] = [
  { id: "1", role: "assistant", createdAt: new Date(), author: { name: "Lia" }, content: "Oi! Sou a Lia, da Livraria Marés. O que você gosta de ler?" },
  { id: "2", role: "user", createdAt: new Date(), content: "Romance policial, de preferência curto." },
  { id: "3", role: "assistant", createdAt: new Date(), author: { name: "Lia" }, content: "Separei dois com menos de 200 páginas. Quer que eu reserve na loja do centro?" },
];
const partes = { content: "marca-texto" };

export default () => (
  <PingaTheme accent="#0f766e" shape="square">
    <style>{".marca-texto { font-family: Georgia, serif; }"}</style>
    <div style={{ width: "100%", height: 420, "--g-conversation-width": "460px", "--g-conversation-gap": "18px", "--g-conversation-text": "17px" } as React.CSSProperties}>
      <Conversation
        conversationId="lia" label="Conversa com a Lia" messages={mensagens} appearance="flat" variant="bubbles" copyable={false} classNames={partes}
        labels={{ user: "Leitor" }} renderAvatar={m => <span>{m.author?.name[0]}</span>}
      />
    </div>
  </PingaTheme>
);
