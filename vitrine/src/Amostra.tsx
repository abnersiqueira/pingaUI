import { ActionButton, Alert, Badge, Button, Checkbox, DataTable, Field, LineChart, Select, SelectionBar, Switch, toast, type BadgeTone, type Column } from "pingaui";
import { Mail, Tag } from "lucide-react";
import { useRef, useState } from "react";

// Pessoas e números inventados.
interface Cliente { id: string; nome: string; plano: string; valor: string; situacao: string; tom: BadgeTone }
const clientes: Cliente[] = ([["Ana Souza", "Anual", "R$ 1.188,00", "Em dia", "success"], ["Bruno Lima", "Mensal", "R$ 129,00", "Vence hoje", "warning"], ["Carla Reis", "Anual", "R$ 1.188,00", "Em dia", "success"], ["Davi Rocha", "Mensal", "R$ 129,00", "Atrasado", "danger"], ["Érica Nunes", "Mensal", "R$ 249,00", "Em dia", "success"], ["Fábio Prado", "Anual", "R$ 2.390,00", "Em teste", "info"], ["Gisele Melo", "Mensal", "R$ 129,00", "Em dia", "success"]] as const)
  .map(([nome, plano, valor, situacao, tom]) => ({ id: nome, nome, plano, valor, situacao, tom }));
const colunas: Column<Cliente>[] = [
  { key: "nome", header: "Cliente", width: "minmax(130px, 1fr)" }, { key: "plano", header: "Plano", width: 92 }, { key: "valor", header: "Valor", width: 116, align: "end" },
  { key: "situacao", header: "Situação", width: 124, cell: c => <Badge size="sm" tone={c.tom} dot>{c.situacao}</Badge> },
];
const id = (c: Cliente) => c.id;
const espera = () => new Promise<void>(r => setTimeout(r, 1200));
const semanas = [["3/11", 212, 190], ["10/11", 238, 221], ["17/11", 226, 230], ["24/11", 271, 249], ["1/12", 264, 268], ["8/12", 296, 281]] as const;

/** Peças de várias famílias juntas: cor, canto, densidade, letra e material aparecem de uma vez. */
export function Amostra() {
  const [ids, setIds] = useState(["Bruno Lima", "Davi Rocha"]), caixa = useRef<HTMLDivElement>(null);
  return (
    <div className="palco-area amostra">
      <div className="amostra-acoes">
        <Button>Salvar</Button>
        <Button variant="soft">Convidar</Button>
        <Button variant="secondary">Editar</Button>
        <ActionButton reserveWidth variant="ghost" onAction={espera}>Atualizar</ActionButton>
        <Button variant="danger" onClick={() => toast({ title: "Mensagem não enviada", description: "Confira a conexão e envie de novo.", tone: "danger" })}>Mostrar erro</Button>
      </div>
      <div className="amostra-par">
        <div className="amostra-campos">
          <Field label="Nome" help="Como aparece no contrato" defaultValue="Ana Souza" />
          <Select label="Setor" defaultValue="vendas" options={[{ value: "vendas", label: "Vendas" }, { value: "suporte", label: "Suporte" }, { value: "financeiro", label: "Financeiro" }]} />
          <Switch label="Avisar por e-mail" defaultChecked />
          <Checkbox label="Copiar o gestor" defaultChecked style={{ marginLeft: -10 }} />
        </div>
        <LineChart label="Chamados por semana" height={210} series={[{ key: "abertos", label: "Abertos", area: true }, { key: "resolvidos", label: "Resolvidos" }]} data={semanas.map(([dia, abertos, resolvidos]) => ({ key: dia, label: dia, values: { abertos, resolvidos } }))} />
      </div>
      <Alert tone="warning" title="Dois clientes sem pagamento este mês">O acesso deles continua por mais 5 dias.</Alert>
      <div ref={caixa} className="amostra-tabela">
        <DataTable label="Clientes" columns={colunas} rows={clientes} getRowId={id} height={300} selectable selectedIds={ids} onSelectedIdsChange={setIds} />
        <SelectionBar container={caixa} count={ids.length} noun={["cliente", "clientes"]} onClear={() => setIds([])} actions={[{ id: "cobrar", label: "Cobrar", icon: <Mail />, done: ["cobrado", "cobrados"], onAction: espera }, { id: "etiquetar", label: "Etiquetar", icon: <Tag />, done: ["etiquetado", "etiquetados"], onAction: espera }]} />
      </div>
    </div>
  );
}
