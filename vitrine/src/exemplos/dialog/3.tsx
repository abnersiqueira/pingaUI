// Uma janela para várias linhas
import { ActionButton, Button, DataTable, Dialog, DialogClose, type Column } from "pingaui";
import { Trash2 } from "lucide-react";
import { useCallback, useState } from "react";

interface Etiqueta { id: string; nome: string }
const colunas: Column<Etiqueta>[] = [{ key: "nome", header: "Etiqueta" }];
const id = (e: Etiqueta) => e.id;

export default function Exemplo() {
  const [etiquetas, setEtiquetas] = useState<Etiqueta[]>([{ id: "1", nome: "Urgente" }, { id: "2", nome: "Financeiro" }, { id: "3", nome: "Retorno" }]);
  // O alvo fica guardado ao fechar, para o título não mudar durante a saída.
  const [alvo, setAlvo] = useState<Etiqueta>();
  const [aberta, setAberta] = useState(false);
  const acoes = useCallback((e: Etiqueta) => (
    <Button size="sm" variant="ghost" aria-label={`Excluir ${e.nome}`} onClick={() => { setAlvo(e); setAberta(true); }}>Excluir</Button>
  ), []);
  return (
    <>
      <DataTable label="Etiquetas" columns={colunas} rows={etiquetas} getRowId={id} rowActions={acoes} height={180} />
      <Dialog open={aberta} onOpenChange={setAberta} title={`Excluir ${alvo?.nome}?`} description="As conversas continuam, sem a etiqueta.">
        <ActionButton
          reserveWidth variant="danger" pendingLabel="Excluindo…"
          icon={<Trash2 size={16} strokeWidth={1.75} absoluteStrokeWidth />}
          onAction={async () => {
            await new Promise(r => setTimeout(r, 300));
            setEtiquetas(lista => lista.filter(e => e !== alvo));
            setAberta(false);
          }}
        >
          Excluir etiqueta
        </ActionButton>
        <DialogClose asChild><Button variant="ghost" autoFocus>Cancelar</Button></DialogClose>
      </Dialog>
    </>
  );
}
