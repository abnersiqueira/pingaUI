// Outra marca, outra forma: cor por coluna, cabeçalho e pé próprios
import { PingaTheme, Kanban, KanbanCard, type KanbanMove } from "pingaui";
import { useState, type CSSProperties } from "react";

interface Pedido { id: string; cliente: string; pecas: number; etapa: string; tipo: string; prazo: string; atrasado?: boolean }
const etapas = [{ id: "corte", title: "Corte", color: "#e0884a" }, { id: "costura", title: "Costura", color: "#8f7ae6", limit: 2 }, { id: "entrega", title: "Entrega", color: "#2f9e6e" }];
// Clientes e pedidos fictícios.
const iniciais: Pedido[] = [
  { id: "1", cliente: "Ateliê Jurema", pecas: 40, etapa: "corte", tipo: "Uniforme", prazo: "Sai na sexta" },
  { id: "2", cliente: "Escola Girassol", pecas: 120, etapa: "corte", tipo: "Uniforme", prazo: "Venceu ontem", atrasado: true },
  { id: "3", cliente: "Bloco do Farol", pecas: 75, etapa: "costura", tipo: "Fantasia", prazo: "Sai em 6 dias" },
];
const cartao = (p: Pedido) => <KanbanCard title={p.cliente} value={`${p.pecas} peças`} tags={[p.tipo]} due={{ label: p.prazo, tone: p.atrasado ? "danger" : "neutral" }} />;

export default function Exemplo() {
  const [pedidos, setPedidos] = useState(iniciais);
  const mover = ({ item, to }: KanbanMove<Pedido>) => setPedidos(atuais => {
    const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
    coluna.splice(to.index, 0, { ...item, etapa: to.column });
    return [...outros.filter(i => i.etapa !== to.column), ...coluna];
  });
  return (
    <PingaTheme accent="#c2410c" shape="square">
      <Kanban
        label="Produção" appearance="flat" columns={etapas} items={pedidos} getItemId={p => p.id} getItemColumn={p => p.etapa} getItemLabel={p => p.cliente} renderItem={cartao} onMove={mover} undoable
        style={{ "--g-kanban-column": "220px", "--g-kanban-gap": "24px", "--g-kanban-card-gap": "4px" } as CSSProperties}
        renderColumnHeader={(c, daColuna) => <strong style={{ borderBottom: `2px solid ${c.color}` }}>{c.title.toUpperCase()} · {daColuna.length}{c.limit ? ` de ${c.limit}` : ""}</strong>}
        renderColumnFooter={(_, daColuna) => `${daColuna.reduce((soma, p) => soma + p.pecas, 0)} peças`}
        emptyMessage={c => `Nada em ${c.title.toLowerCase()}`} onAddItem={c => setPedidos(atuais => [...atuais, { id: crypto.randomUUID(), cliente: `Pedido ${atuais.length + 1}`, pecas: 10, etapa: c.id, tipo: "Avulso", prazo: "Sem prazo" }])}
        labels={{ add: "Novo pedido", addTo: coluna => `Novo pedido em ${coluna}`, done: (pedido, coluna) => `${pedido} seguiu para ${coluna}` }}
      />
    </PingaTheme>
  );
}
