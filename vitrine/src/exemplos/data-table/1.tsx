// 10.000 linhas com seleção
import { DataTable, type Column } from "pingaui";

interface Cliente { id: string; nome: string; cidade: string; valor: number }

const nomes = ["Ana", "Bruno", "Carla", "Álvaro", "Davi", "Érica"];
const cidades = ["Recife", "Curitiba", "Goiânia"];
const clientes: Cliente[] = Array.from({ length: 10_000 }, (_, i) => ({
  id: String(i),
  nome: `${nomes[i % 6]} ${i}`,
  cidade: cidades[i % 3]!,
  valor: (i * 37) % 5000,
}));

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const colunas: Column<Cliente>[] = [
  { key: "nome", header: "Nome" },
  { key: "cidade", header: "Cidade" },
  { key: "valor", header: "Valor", align: "end", cell: c => reais(c.valor) },
];
const id = (c: Cliente) => c.id;

export default function Exemplo() {
  return <DataTable label="Clientes" columns={colunas} rows={clientes} getRowId={id} height={400} selectable />;
}
