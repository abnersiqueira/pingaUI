// Com a DataTable: agir sobre os selecionados
import { DataTable, SelectionBar, type Column, type SelectionBarAction } from "pingaui";
import { Archive, Download, Tag, Trash2, UserPlus, Users } from "lucide-react";
import { useMemo, useRef, useState } from "react";

interface Cliente { id: string; nome: string; cidade: string; arquivado: boolean }

const nomes = ["Ana Souza", "Bruno Lima", "Carla Dias", "Davi Rocha", "Érica Nunes", "Fábio Reis", "Gisele Prado", "Heitor Melo"];
const cidades = ["Recife", "Curitiba", "Goiânia"];
const todos: Cliente[] = Array.from({ length: 340 }, (_, i) => ({ id: String(i + 1), nome: `${nomes[i % 8]} ${i + 1}`, cidade: cidades[i % 3]!, arquivado: i % 7 === 3 }));
const colunas: Column<Cliente>[] = [
  { key: "nome", header: "Nome" },
  { key: "cidade", header: "Cidade" },
  { key: "arquivado", header: "Situação", value: c => (c.arquivado ? "Arquivado" : "Ativo") },
];
const id = (c: Cliente) => c.id;
const espera = (ms: number) => new Promise<void>(pronto => setTimeout(pronto, ms));

export default function Exemplo() {
  const [clientes, setClientes] = useState(todos);
  const [ids, setIds] = useState(["2", "3", "4"]);
  const caixa = useRef<HTMLDivElement>(null);
  const escolhidos = useMemo(() => clientes.filter(c => ids.includes(c.id)), [clientes, ids]);
  const ativos = useMemo(() => escolhidos.filter(c => !c.arquivado).map(id), [escolhidos]);

  const arquivar = (quais: string[], arquivado: boolean) => setClientes(l => l.map(c => (quais.includes(c.id) ? { ...c, arquivado } : c)));
  const acoes: SelectionBarAction[] = [
    {
      id: "arquivar", label: "Arquivar", icon: <Archive />, done: ["arquivado", "arquivados"],
      affects: ativos, reason: n => (n === 1 ? "já está" : "já estão"),
      onAction: async ({ ids: quais = [] }) => {
        await espera(700);
        arquivar(quais, true);
        setIds([]);
        return { undo: () => arquivar(quais, false) };
      },
    },
    { id: "etiquetar", label: "Etiquetar", icon: <Tag />, done: ["etiquetado", "etiquetados"], onAction: () => espera(500) },
    { id: "exportar", label: "Exportar", icon: <Download />, done: ["exportado", "exportados"], onAction: () => espera(900) },
    { id: "atribuir", label: "Atribuir", icon: <UserPlus />, done: ["atribuído", "atribuídos"], onAction: () => espera(500) },
    { id: "unir", label: "Unir cadastros", icon: <Users />, done: ["unido", "unidos"], onAction: () => espera(500) },
    {
      id: "excluir", label: "Excluir", icon: <Trash2 />, tone: "danger", confirm: true, done: ["excluído", "excluídos"],
      onAction: async ({ ids: quais = [] }) => {
        await espera(700);
        setClientes(l => l.filter(c => !quais.includes(c.id)));
        return { undo: () => setClientes(clientes) };
      },
    },
  ];

  return (
    <div ref={caixa}>
      <DataTable label="Clientes" columns={colunas} rows={clientes} getRowId={id} height={400} selectable selectedIds={ids} onSelectedIdsChange={setIds} />
      <SelectionBar
        container={caixa} count={ids.length} noun={["cliente", "clientes"]} actions={acoes} onClear={() => setIds([])}
        total={clientes.length} onSelectAll={() => setIds(clientes.map(id))}
        items={escolhidos.map(c => ({ id: c.id, label: c.nome, detail: c.cidade }))} onRemoveItem={fora => setIds(l => l.filter(i => i !== fora))}
      />
    </div>
  );
}
