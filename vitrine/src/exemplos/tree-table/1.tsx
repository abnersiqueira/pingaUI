// Tabela com linhas que abrem em níveis
import { TreeTable } from "pingaui";

export default () => <TreeTable label="Setores" defaultExpanded={["at"]} columns={[{ id: "nome", header: "Setor", cell: (d: { nome: string; n: number }) => d.nome }, { id: "n", header: "Pessoas", align: "end", cell: d => d.n, sortValue: d => d.n }]} rows={[{ id: "at", data: { nome: "Atendimento", n: 14 }, children: [{ id: "n1", data: { nome: "Nível 1", n: 9 } }, { id: "n2", data: { nome: "Nível 2", n: 5 } }] }, { id: "v", data: { nome: "Vendas", n: 6 } }]} />;
