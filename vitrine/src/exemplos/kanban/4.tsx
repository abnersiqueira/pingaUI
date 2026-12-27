// Quadro de negócios, com sugestão da IA e desfazer
import { Kanban, KanbanCard, type KanbanCardNote, type KanbanCardOwner, type KanbanMove, type KanbanSuggestion } from "pingaui";
import { useState } from "react";

interface Negocio { id: string; empresa: string; valor: number; etapa: string; dono: KanbanCardOwner; situacao: string | KanbanCardNote }
const livia: KanbanCardOwner = { name: "Lívia Melo", color: "#f0c98a" }, renan: KanbanCardOwner = { name: "Renan Costa", color: "#b9d4ff" }, taina: KanbanCardOwner = { name: "Tainá Souza", color: "#7fe3c4" };
const assistente: KanbanCardOwner = { name: "Assistente de IA", initials: "IA", color: "#b9d4ff", ai: true };
const etapas = [{ id: "qualificacao", title: "Qualificação" }, { id: "proposta", title: "Proposta" }, { id: "negociacao", title: "Negociação" }, { id: "perdido", title: "Perdido" }];
// Empresas, pessoas e valores fictícios.
const iniciais: Negocio[] = [
  { id: "1", empresa: "Rede Bom Pão", valor: 18400, etapa: "qualificacao", dono: livia, situacao: "Chegou hoje" },
  { id: "2", empresa: "Studio Lótus", valor: 4200, etapa: "qualificacao", dono: assistente, situacao: "Esperando resposta" },
  { id: "3", empresa: "Farmácia Central", valor: 9600, etapa: "qualificacao", dono: livia, situacao: "Reunião na terça" },
  { id: "4", empresa: "Colégio Horizonte", valor: 32000, etapa: "proposta", dono: taina, situacao: { label: "Parado há 9 dias", tone: "warning" } },
  { id: "5", empresa: "Transportes Lima", valor: 14700, etapa: "proposta", dono: renan, situacao: "Abriu a proposta" },
  { id: "6", empresa: "Hotel Maré Alta", valor: 27500, etapa: "negociacao", dono: taina, situacao: "Contrato em revisão" },
  { id: "7", empresa: "Óticas Visão", valor: 11300, etapa: "negociacao", dono: livia, situacao: "Pediu desconto" },
  { id: "8", empresa: "Gráfica Aurora", valor: 6100, etapa: "perdido", dono: renan, situacao: "Escolheu outro" },
];
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
// Fora do componente: a função não muda, e só os cartões que mudaram se redesenham.
const cartao = (n: Negocio) => <KanbanCard title={n.empresa} value={reais(n.valor)} owner={n.dono} status={n.situacao} />;

export default function Exemplo() {
  const [negocios, setNegocios] = useState(iniciais);
  const [sugestoes, setSugestoes] = useState<KanbanSuggestion[]>([{ itemId: "1", to: "proposta", reason: "Pediu preço para 12 lojas ontem." }]);
  const tirar = (s: KanbanSuggestion) => setSugestoes(atuais => atuais.filter(a => a !== s));
  const mover = ({ item, to, suggestion }: KanbanMove<Negocio>) => {
    if (suggestion) tirar(suggestion);
    setNegocios(atuais => {
      const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
      coluna.splice(to.index, 0, { ...item, etapa: to.column });
      return [...outros.filter(i => i.etapa !== to.column), ...coluna];
    });
  };
  const total = negocios.reduce((soma, n) => soma + n.valor, 0);
  return (
    <Kanban
      label="Negócios" appearance="panel" columns={etapas} items={negocios} getItemId={n => n.id} getItemColumn={n => n.etapa} getItemLabel={n => n.empresa} renderItem={cartao} onMove={mover}
      columnSummary={(_, daColuna) => { const soma = daColuna.reduce((t, n) => t + n.valor, 0); return { value: reais(soma), share: soma / total }; }}
      suggestions={sugestoes} onSuggestionReject={tirar} undoable collapsible defaultCollapsed={["perdido"]}
    />
  );
}
