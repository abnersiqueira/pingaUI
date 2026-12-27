// Ações por linha e textos longos
import { Button, DataTable, type Column } from "pingaui";

interface Contrato { id: string; cliente: string; cidade: string; valor: number }

const contratos: Contrato[] = Array.from({ length: 50 }, (_, i) => ({
  id: String(i + 1),
  cliente: i === 1 ? "Associação Comercial e Industrial do Vale do São Francisco" : `Cliente ${i + 1}`,
  cidade: ["Recife", "Petrolina", "Goiânia"][i % 3]!,
  valor: i === 0 ? 1234567890.12 : 850 + i * 120,
}));

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const colunas: Column<Contrato>[] = [
  { key: "cliente", header: "Cliente" },
  { key: "cidade", header: "Cidade" },
  { key: "valor", header: "Valor", align: "end", width: 110, cell: c => reais(c.valor) },
];
const id = (c: Contrato) => c.id;
const acoes = (c: Contrato) => <Button size="sm" variant="ghost" aria-label={`Abrir ${c.cliente}`}>Abrir</Button>;

export default function Exemplo() {
  return <DataTable label="Com ações" columns={colunas} rows={contratos} getRowId={id} rowActions={acoes} height={320} />;
}
