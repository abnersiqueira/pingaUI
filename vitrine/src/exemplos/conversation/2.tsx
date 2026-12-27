// Etapas e resultado dentro da resposta
import { Avatar, Conversation, Item, Trace, type ConversationMessage, type TraceStep } from "pingaui";

interface Mensagem extends ConversationMessage { etapas?: TraceStep[]; atrasados?: { nome: string; venceu: string; valor: string }[] }

const mensagens: Mensagem[] = [
  { id: "1", role: "user", createdAt: new Date(), content: "Quem está com a mensalidade atrasada e quanto falta receber?" },
  {
    id: "2", role: "assistant", createdAt: new Date(), content: "Três clientes estão em atraso e falta receber R$ 5.320 no total. Nenhum deles pagou hoje.", version: { index: 1, count: 3 },
    etapas: [
      { id: "cobrancas", title: "Consultou cobranças", status: "success", duration: 1100, detail: "148 cobranças, vencidas até hoje: 3" },
      { id: "extrato", title: "Conferiu pagamentos de hoje", status: "success", duration: 900, detail: "Extrato bancário de 4 minutos atrás: nenhum deles" },
    ],
    atrasados: [
      { nome: "Padaria Aurora", venceu: "Venceu há 12 dias", valor: "R$ 2.480" },
      { nome: "Clínica Vértice", venceu: "Venceu há 9 dias", valor: "R$ 1.950" },
      { nome: "Autopeças Norte", venceu: "Venceu há 4 dias", valor: "R$ 890" },
    ],
  },
];

// Fora do componente: a função não muda, e um token novo redesenha só a mensagem dele.
const desenhar = (m: Mensagem) => (
  <div style={{ display: "grid", gap: 12 }}>
    {m.etapas ? <Trace label="O que a IA fez" steps={m.etapas} /> : null}
    <p style={{ margin: 0 }}>{m.content}</p>
    {m.atrasados?.map(a => <Item key={a.nome} media={<Avatar name={a.nome} size="sm" />} title={a.nome} description={a.venceu} meta={a.valor} />)}
  </div>
);

export default () => (
  <div style={{ height: 560 }}>
    <Conversation conversationId="etapas" title="Cobranças de dezembro" messages={mensagens} renderMessage={desenhar} onVersionChange={() => {}} onRegenerate={() => {}} />
  </div>
);
