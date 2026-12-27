// Todos os estados à vista
import { Kanban, KanbanCard, type KanbanMove } from "pingaui";
import { useState } from "react";

interface Cartao { id: string; nome: string; etapa: string }
const etapas = [{ id: "novo", title: "Novo" }, { id: "analise", title: "Em análise", limit: 1 }, { id: "aceito", title: "Aceito" }, { id: "fora", title: "Arquivado" }];
const iniciais: Cartao[] = [{ id: "salvar", nome: "Este não consegue salvar", etapa: "novo" }, { id: "cheia", nome: "Sugestão para coluna cheia", etapa: "novo" }, { id: "limite", nome: "Ocupa o limite", etapa: "analise" }, { id: "guardado", nome: "Guardado", etapa: "fora" }];
const comuns = { getItemId: (i: Cartao) => i.id, getItemColumn: (i: Cartao) => i.etapa, getItemLabel: (i: Cartao) => i.nome };

export default function Exemplo() {
  const [itens, setItens] = useState(iniciais);
  const mover = async ({ item, to }: KanbanMove<Cartao>) => {
    await new Promise(r => setTimeout(r, 700));
    if (item.id === "salvar") throw new Error("503");
    setItens(atuais => {
      const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
      coluna.splice(to.index, 0, { ...item, etapa: to.column });
      return [...outros.filter(i => i.etapa !== to.column), ...coluna];
    });
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24 }}>
      <Kanban
        {...comuns} label="Estados" appearance="panel" columns={etapas} items={itens} onMove={mover} undoable collapsible defaultCollapsed={["fora"]} onAddItem={() => {}}
        suggestions={[{ itemId: "cheia", to: "analise", reason: "Os documentos chegaram." }, { itemId: "limite", to: "aceito", reason: "Tudo conferido." }]}
        renderItem={i => <KanbanCard title={i.nome} status={i.id === "limite" ? { label: "Conferido", tone: "success" } : i.id === "salvar" ? { label: "Sem conexão", tone: "danger" } : { label: "Espera há 3 dias", tone: "warning" }} />}
      />
      <Kanban {...comuns} label="Carregando" appearance="flat" loading columns={etapas.slice(0, 2)} items={[]} onMove={() => {}} renderItem={i => i.nome} />
    </div>
  );
}
