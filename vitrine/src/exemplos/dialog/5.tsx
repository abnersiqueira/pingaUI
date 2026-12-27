// Excluir este pedido, com a linha certa acesa
import { ActionButton, Button, DataTable, Dialog, DialogClose, type Column } from "pingaui";
import { useCallback, useState } from "react";

interface Pedido { id: string; cliente: string; valor: number }
const nomes = ["Ana Souza", "Bruno Lima", "Carla Dias", "Davi Rocha", "Érica Nunes", "Fábio Reis", "Gisele Prado"];
const iniciais: Pedido[] = nomes.map((cliente, i) => ({ id: String(1042 + i), cliente, valor: 480 + ((i * 737) % 4200) }));
const colunas: Column<Pedido>[] = [
  { key: "id", header: "Pedido", width: "6rem" },
  { key: "cliente", header: "Cliente" },
];
const id = (p: Pedido) => p.id;

export default function Exemplo() {
  const [pedidos, setPedidos] = useState(iniciais);
  const [alvo, setAlvo] = useState<Pedido>();
  const [aberta, setAberta] = useState(false);
  const acoes = useCallback((p: Pedido) => <Button size="sm" variant="ghost" aria-label={`Excluir pedido ${p.id}`} onClick={() => { setAlvo(p); setAberta(true); }}>Excluir</Button>, []);
  return (
    <>
      <DataTable label="Pedidos" columns={colunas} rows={pedidos} getRowId={id} rowActions={acoes} actionsWidth={96} height={356} />
      <Dialog open={aberta} onOpenChange={setAberta} spotlight="[role=row]" title="Excluir este pedido?" description={`${alvo?.cliente} deixa de ver o pedido ${alvo?.id}. Não dá para desfazer.`}>
        <ActionButton
          reserveWidth variant="danger" pendingLabel="Excluindo…"
          onAction={async () => {
            await new Promise(r => setTimeout(r, 300));
            setPedidos(lista => lista.filter(p => p !== alvo));
            setAberta(false);
          }}
        >
          Excluir pedido
        </ActionButton>
        <DialogClose asChild><Button variant="ghost" autoFocus>Cancelar</Button></DialogClose>
      </Dialog>
    </>
  );
}
