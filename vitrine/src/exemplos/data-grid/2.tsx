// 10.000 linhas e 20 colunas
import { DataGrid, type DataGridChange, type DataGridColumn } from "pingaui";
import { useState } from "react";

type Produto = Record<string, string | number> & { id: string };

const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const nomes = ["Café torrado", "Arroz integral", "Azeite", "Feijão preto", "Farinha de milho", "Mel", "Castanha", "Chá mate"];
const produtos: Produto[] = Array.from({ length: 10_000 }, (_, i) => ({
  id: String(i), nome: `${nomes[i % 8]} ${i + 1}`, codigo: `SKU-${String(i + 1).padStart(5, "0")}`, custo: 4 + ((i * 17) % 900) / 10, preco: 9 + ((i * 31) % 1900) / 10, estoque: (i * 13) % 700,
  ...Object.fromEntries(meses.map((_, m) => [`m${m}`, (i * 7 + m * 53) % 400])), minimo: 20 + (i % 30), reserva: i % 9, transito: (i * 3) % 60,
}));
const colunas: DataGridColumn<Produto>[] = [
  { key: "nome", header: "Produto", width: 200 },
  { key: "codigo", header: "Código", width: 120, readOnly: true },
  { key: "custo", header: "Custo", type: "money", width: 110 },
  { key: "preco", header: "Preço", type: "money", width: 110 },
  { key: "estoque", header: "Estoque", type: "number", width: 96 },
  ...meses.map((mes, m): DataGridColumn<Produto> => ({ key: `m${m}`, header: mes, type: "number", width: 84 })),
  { key: "minimo", header: "Mínimo", type: "number", width: 96 },
  { key: "reserva", header: "Reserva", type: "number", width: 96 },
  { key: "transito", header: "Em trânsito", type: "number", width: 110 },
];
const id = (p: Produto) => p.id;

export default function Exemplo() {
  const [rows, setRows] = useState(produtos);
  const mudar = (changes: DataGridChange<Produto>[]) => setRows(atual => {
    const novas = atual.slice();
    for (const c of changes) { const i = Number(c.id); novas[i] = { ...novas[i]!, [c.key]: c.value as string | number }; }
    return novas;
  });
  return <DataGrid label="Estoque" columns={colunas} rows={rows} getRowId={id} onChange={mudar} density="compact" freezeFirstColumn maxHeight={480} />;
}
