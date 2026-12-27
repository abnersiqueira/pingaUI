// 1.000 cartões, com altura própria
import { Kanban, KanbanCard, type KanbanMove } from "pingaui";
import { useState } from "react";

interface Negocio { id: string; empresa: string; valor: number; etapa: string }
const etapas = ["Novo", "Contato", "Proposta", "Negociação", "Fechado"].map(title => ({ id: title, title }));
const nomes = ["Padaria", "Oficina", "Clínica", "Livraria", "Mercado"], donos = ["Lívia Melo", "Renan Costa", "Tainá Souza"];
const iniciais: Negocio[] = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), empresa: `${nomes[i % 5]} ${i + 1}`, valor: 500 + ((i * 7919) % 200) * 50, etapa: etapas[(i * 7) % 5]!.id }));
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const cartao = (n: Negocio) => <KanbanCard title={n.empresa} value={reais(n.valor)} owner={donos[Number(n.id) % 3]} />;

export default function Exemplo() {
  const [negocios, setNegocios] = useState(iniciais);
  const mover = ({ item, to }: KanbanMove<Negocio>) => setNegocios(atuais => {
    const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
    coluna.splice(to.index, 0, { ...item, etapa: to.column });
    return [...outros.filter(i => i.etapa !== to.column), ...coluna];
  });
  return (
    <Kanban
      label="Carteira" appearance="panel" height={520} columns={etapas} items={negocios} getItemId={n => n.id} getItemColumn={n => n.etapa} getItemLabel={n => n.empresa} renderItem={cartao} onMove={mover} undoable
      columnSummary={(_, daColuna) => ({ value: reais(daColuna.reduce((soma, n) => soma + n.valor, 0)) })}
    />
  );
}
