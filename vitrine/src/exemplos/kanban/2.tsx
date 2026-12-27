// O sistema pode recusar: o cartão volta
import { Kanban, toast, type KanbanMove } from "pingaui";
import { useState } from "react";

interface Cartao { id: string; nome: string; etapa: string }
const etapas = [{ id: "aberto", title: "Aberto" }, { id: "encerrado", title: "Encerrado" }];
const esperar = () => new Promise(r => setTimeout(r, 900));

export default function Exemplo() {
  const [itens, setItens] = useState<Cartao[]>([{ id: "1", nome: "Troca de produto", etapa: "aberto" }, { id: "2", nome: "Sem permissão para encerrar", etapa: "aberto" }]);
  const salvar = async ({ item, to }: KanbanMove<Cartao>) => {
    await esperar();
    if (item.id === "2" && to.column === "encerrado") {
      toast({ title: "Você não pode encerrar este chamado.", tone: "danger" });
      throw new Error("sem permissão");
    }
    setItens(atuais => {
      const outros = atuais.filter(i => i.id !== item.id), coluna = outros.filter(i => i.etapa === to.column);
      coluna.splice(to.index, 0, { ...item, etapa: to.column });
      return [...outros.filter(i => i.etapa !== to.column), ...coluna];
    });
  };
  return <Kanban label="Chamados" columns={etapas} items={itens} getItemId={i => i.id} getItemColumn={i => i.etapa} getItemLabel={i => i.nome} renderItem={i => i.nome} onMove={salvar} />;
}
