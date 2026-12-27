import { DataGrid, Kanban, KanbanCard, SegmentedControl, type DataGridColumn, type KanbanColumn } from "pingaui";
import { useState } from "react";
import { cores, equipe, etapas, type Negocio } from "./dados";
import { mover, recusarSugestao, salvarNegocios, useServidor } from "./servidor";
import s from "./tela.module.css";

export const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const soma = (lista: Negocio[]) => lista.reduce((total, n) => total + n.valor, 0);

const id = (n: Negocio) => n.id, etapa = (n: Negocio) => n.etapa, empresa = (n: Negocio) => n.empresa;
const cartao = (n: Negocio) => <KanbanCard title={n.empresa} value={reais(n.valor)} owner={{ name: n.dono, color: cores[n.dono] }} status={n.parado ? { label: n.proximo, tone: "warning" } : n.proximo} />;
const colunas: DataGridColumn<Negocio>[] = [
  { key: "empresa", header: "Empresa", width: 220, validate: v => (String(v).trim() ? null : "Dê um nome para a empresa") },
  { key: "etapa", header: "Etapa", type: "select", options: etapas.map(e => ({ value: e.id, label: e.title })), width: 170 },
  { key: "valor", header: "Valor", type: "money", width: 150, validate: v => (typeof v === "number" && v >= 0 ? null : "Informe um valor a partir de zero") },
  { key: "dono", header: "Responsável", type: "select", options: equipe.map(nome => ({ value: nome, label: nome })), width: 180 },
  { key: "proximo", header: "Próximo passo", minWidth: 200 },
];
const visoes = [{ value: "quadro", label: "Quadro" }, { value: "planilha", label: "Planilha" }];

export function Negocios() {
  const negocios = useServidor(e => e.negocios), sugestoes = useServidor(e => e.sugestoes), [visao, setVisao] = useState("quadro"), total = soma(negocios);
  return (
    <div className={s.negocios}>
      <div className={s.barra}><p><b>{reais(total)}</b> em {negocios.length} negócios</p><SegmentedControl label="Visão" options={visoes} value={visao} onValueChange={setVisao} /></div>
      {visao === "quadro" ? (
        <Kanban
          label="Funil de vendas" appearance="panel" className={s.quadro} height="100%" columns={etapas as KanbanColumn[]} items={negocios} getItemId={id} getItemColumn={etapa} getItemLabel={empresa}
          renderItem={cartao} onMove={mover} undoable suggestions={sugestoes} onSuggestionReject={recusarSugestao}
          columnSummary={(_, daColuna) => ({ value: reais(soma(daColuna)), share: total ? soma(daColuna) / total : 0 })}
        />
      ) : <DataGrid label="Negócios" columns={colunas} rows={negocios} getRowId={id} onChange={salvarNegocios} freezeFirstColumn maxHeight={560} />}
    </div>
  );
}
