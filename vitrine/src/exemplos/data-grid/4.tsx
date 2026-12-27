// Outra marca, com desenho e editor próprios
import { DataGrid, PingaTheme, type DataGridChange, type DataGridColumn } from "pingaui";
import { useState, type CSSProperties } from "react";

interface Tarefa { id: string; tarefa: string; dono: string; andamento: number; horas: number | null }
const inicio: Tarefa[] = [
  { id: "1", tarefa: "Trocar o forno da loja 3", dono: "Lia Moura", andamento: 80, horas: 6 },
  { id: "2", tarefa: "Treinar o time do caixa", dono: "Téo Santos", andamento: 35, horas: 12 },
  { id: "3", tarefa: "Rever o cardápio de verão", dono: "Rita Campos", andamento: 100, horas: 9.5 },
  { id: "4", tarefa: "Contratar duas pessoas", dono: "Lia Moura", andamento: 10, horas: null },
];
const colunas: DataGridColumn<Tarefa>[] = [
  { key: "tarefa", header: "Tarefa", width: 230 },
  { key: "dono", header: "Quem cuida", width: 170, render: ({ text }) => <span style={{ display: "flex", alignItems: "center", gap: 8 }}><i style={{ display: "grid", placeItems: "center", width: 24, height: 24, background: "var(--g-accent-soft)", color: "var(--g-accent)", font: "600 10px var(--g-font)" }}>{text.split(" ").map(p => p[0]).join("")}</i>{text}</span> },
  {
    key: "andamento", header: "Andamento", type: "number", width: 190, align: "start", format: v => `${v}%`, parse: t => (/^\s*\d{1,3}\s*%?\s*$/.test(t) && Number.parseInt(t) <= 100 ? Number.parseInt(t) : undefined),
    render: ({ value, text }) => <span style={{ display: "flex", alignItems: "center", gap: 10 }}><i style={{ width: 90, height: 4, background: `linear-gradient(var(--g-action) 0 0) 0 / ${value}% 100% no-repeat, var(--g-border)` }} />{text}</span>,
    editor: ({ value, label, commit, cancel }) => <input type="range" min={0} max={100} step={5} defaultValue={Number(value)} aria-label={label} style={{ width: "100%", margin: "0 14px", accentColor: "var(--g-action)" }} onKeyDown={e => { if (e.key === "Enter") commit(Number(e.currentTarget.value)); }} onPointerUp={e => commit(Number(e.currentTarget.value))} onBlur={cancel} />,
  },
  { key: "horas", header: "Horas", type: "number", width: 100 },
];
const id = (t: Tarefa) => t.id;
const medidas = { "--g-data-grid-row": "52px", "--g-data-grid-pad": "18px" } as CSSProperties;

export default function Exemplo() {
  const [rows, setRows] = useState(inicio);
  const mudar = (changes: DataGridChange<Tarefa>[]) => setRows(atual => atual.map(r => changes.reduce((a, c) => (c.id === r.id ? { ...a, [c.key]: c.value } : a), r)));
  return (
    <PingaTheme accent="#e4572e" shape="square">
      <DataGrid label="Tarefas da semana" columns={colunas} rows={rows} getRowId={id} onChange={mudar} appearance="flat" style={medidas} labels={{ rows: n => `${n} tarefas` }} />
    </PingaTheme>
  );
}
