// Em uma tabela
import { Badge, DataTable, type Column } from "pingaui";

const conversas = [
  { id: "1", cliente: "Ana Souza", situacao: "Aguardando retorno do cliente" },
  { id: "2", cliente: "Bruno Lima", situacao: "Aberta" },
];
const colunas: Column<(typeof conversas)[number]>[] = [
  { key: "cliente", header: "Cliente" },
  { key: "situacao", header: "Situação", width: 140, cell: c => <Badge tone={c.situacao === "Aberta" ? "info" : "warning"} dot>{c.situacao}</Badge> },
];
const id = (c: (typeof conversas)[number]) => c.id;

export default () => <DataTable label="Conversas" columns={colunas} rows={conversas} getRowId={id} height={132} />;
