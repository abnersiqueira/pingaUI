// Os estados
import { DataGrid, type DataGridChange, type DataGridColumn } from "pingaui";
import { useState } from "react";

interface Meta { id: string; pessoa: string; meta: number | null; dia: string | null }
const colunas: DataGridColumn<Meta>[] = [
  { key: "pessoa", header: "Mude uma célula desta linha", minWidth: 210, readOnly: true },
  { key: "meta", header: "Meta", type: "money", width: 150, validate: v => (Number(v) > 50_000 ? "O teto é R$ 50.000,00" : null) },
  { key: "dia", header: "Revisão", type: "date", width: 140 },
];
const inicio: Meta[] = [
  { id: "salva", pessoa: "Salva em meio segundo", meta: 12000, dia: "2027-01-15" },
  { id: "demora", pessoa: "Demora 20 segundos", meta: 18500, dia: "2027-01-22" },
  { id: "falha", pessoa: "Falha uma vez, depois salva", meta: 9000, dia: "2027-02-05" },
  { id: "teto", pessoa: "Recusa meta acima de R$ 50.000", meta: 48000, dia: "2027-02-12" },
];
const id = (m: Meta) => m.id;
const esperar = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const titulo = { margin: "0 0 8px", color: "var(--g-muted)", fontSize: 13 };

export default function Exemplo() {
  const [rows, setRows] = useState(inicio), [falhou, setFalhou] = useState(false), [vez, setVez] = useState(0);
  const salvar = async (changes: DataGridChange<Meta>[]) => {
    await esperar(changes.some(c => c.id === "demora") ? 20_000 : 500);
    if (!falhou && changes.some(c => c.id === "falha")) { setFalhou(true); throw new Error("503"); }
    setRows(atual => atual.map(r => changes.reduce((a, c) => (c.id === r.id ? { ...a, [c.key]: c.value } : a), r)));
  };
  return (
    <div style={{ display: "grid", gap: 24, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }}>
      <div style={{ gridColumn: "1 / -1", minWidth: 0 }}><p style={titulo}>Por célula</p><DataGrid label="Metas" columns={colunas} rows={rows} getRowId={id} onChange={salvar} /></div>
      <div style={{ minWidth: 0 }}><p style={titulo}>Carregando</p><DataGrid label="Metas, carregando" columns={colunas} rows={undefined} getRowId={id} loading /></div>
      <div style={{ minWidth: 0 }}><p style={titulo}>Vazio</p><DataGrid label="Metas, vazia" columns={colunas} rows={[]} getRowId={id} onAddRow={() => {}} emptyMessage="Nenhuma meta neste trimestre" /></div>
      <div style={{ minWidth: 0 }}><p style={titulo}>Falhou ao abrir</p><DataGrid label="Metas, com erro" columns={colunas} rows={undefined} getRowId={id} error onRetry={() => setVez(vez + 1)} /></div>
      <div style={{ minWidth: 0 }}><p style={titulo}>Falhou ao atualizar, só leitura</p><DataGrid label="Metas, de leitura" columns={colunas} rows={inicio.slice(0, 3)} getRowId={id} error onRetry={() => setVez(vez + 1)} /></div>
    </div>
  );
}
