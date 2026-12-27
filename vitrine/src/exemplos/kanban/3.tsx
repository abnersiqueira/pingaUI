// Limite de cartões e ação na coluna
import { Button, Kanban, type KanbanMove } from "pingaui";
import { Plus } from "lucide-react";
import { useState } from "react";

interface Cartao { id: string; nome: string; etapa: string }
const etapas = [{ id: "fazer", title: "A fazer" }, { id: "fazendo", title: "Fazendo", limit: 2 }, { id: "feito", title: "Feito" }];

export default function Exemplo() {
  const [itens, setItens] = useState<Cartao[]>([
    { id: "1", nome: "Revisar o fluxo de boas-vindas", etapa: "fazer" }, { id: "2", nome: "Importar contatos", etapa: "fazendo" }, { id: "3", nome: "Treinar a equipe", etapa: "fazendo" },
  ]);
  const mover = ({ item, to }: KanbanMove<Cartao>) => setItens(atuais => {
    const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
    coluna.splice(to.index, 0, { ...item, etapa: to.column });
    return [...outros.filter(i => i.etapa !== to.column), ...coluna];
  });
  const criar = (etapa: string) => setItens(atuais => [...atuais, { id: crypto.randomUUID(), nome: `Tarefa ${atuais.length + 1}`, etapa }]);
  return (
    <Kanban
      label="Implantação" columns={etapas} items={itens} height={320} getItemId={i => i.id} getItemColumn={i => i.etapa} getItemLabel={i => i.nome} renderItem={i => i.nome} onMove={mover}
      columnActions={c => <Button iconOnly size="sm" variant="ghost" disabled={itens.filter(i => i.etapa === c.id).length >= (c.limit ?? Infinity)} aria-label={`Nova tarefa em ${c.title}`} onClick={() => criar(c.id)}><Plus size={16} aria-hidden="true" /></Button>}
    />
  );
}
