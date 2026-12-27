// Filtro sem resultado
import { Button, DataTable, EmptyState, Field, type Column } from "pingaui";
import { useMemo, useState } from "react";

const clientes = [{ id: "1", nome: "Ana Souza" }, { id: "2", nome: "Bruno Lima" }];
const colunas: Column<(typeof clientes)[number]>[] = [{ key: "nome", header: "Nome" }];
const id = (c: (typeof clientes)[number]) => c.id;

export default function Exemplo() {
  const [filtro, setFiltro] = useState("Zeca");
  const linhas = useMemo(() => clientes.filter(c => c.nome.toLowerCase().includes(filtro.toLowerCase())), [filtro]);
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Field label="Filtrar por nome" value={filtro} onChange={e => setFiltro(e.target.value)} />
      <DataTable
        label="Clientes filtrados" columns={colunas} rows={linhas} getRowId={id} height={220}
        emptyMessage={<EmptyState title="Nenhum cliente encontrado" description="Mude o nome ou limpe o filtro." action={<Button variant="secondary" onClick={() => setFiltro("")}>Limpar filtro</Button>} />}
      />
    </div>
  );
}
