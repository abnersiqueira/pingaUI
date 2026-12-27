// Funil de vendas
import { Kanban, formatMoney, type KanbanMove } from "pingaui";
import { useState } from "react";

interface Cartao { id: string; cliente: string; valor: number; etapa: string }
const etapas = [{ id: "novo", title: "Novo" }, { id: "proposta", title: "Proposta" }, { id: "fechado", title: "Fechado" }];
// Pessoas e valores fictícios.
const iniciais: Cartao[] = [
  { id: "1", cliente: "Ana Souza", valor: 1200, etapa: "novo" }, { id: "2", cliente: "Bruno Lima", valor: 890, etapa: "novo" },
  { id: "3", cliente: "Carla Reis", valor: 4500, etapa: "novo" }, { id: "4", cliente: "Davi Rocha", valor: 2300, etapa: "proposta" },
];

export default function Exemplo() {
  const [itens, setItens] = useState(iniciais);
  const mover = ({ item, to }: KanbanMove<Cartao>) => setItens(atuais => {
    const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
    coluna.splice(to.index, 0, { ...item, etapa: to.column });
    return [...outros.filter(i => i.etapa !== to.column), ...coluna];
  });
  return (
    <Kanban
      label="Funil de vendas" columns={etapas} items={itens} height={380}
      getItemId={i => i.id} getItemColumn={i => i.etapa} getItemLabel={i => i.cliente} onMove={mover}
      renderItem={i => <><a href={`#cliente-${i.id}`} style={{ color: "inherit", fontWeight: 600 }}>{i.cliente}</a><br /><span style={{ color: "var(--g-muted)", fontSize: 13 }}>{formatMoney(i.valor)}</span></>}
    />
  );
}
