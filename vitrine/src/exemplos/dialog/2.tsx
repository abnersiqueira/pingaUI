// Confirmação, controlada de fora
import { ActionButton, Button, Dialog, DialogClose } from "pingaui";
import { Trash2 } from "lucide-react";
import { useState } from "react";

export default function Exemplo() {
  const [aberta, setAberta] = useState(false);
  const excluir = async () => {
    await new Promise(r => setTimeout(r, 1200));
    setAberta(false);
  };
  return (
    <Dialog
      open={aberta}
      onOpenChange={setAberta}
      trigger={<Button variant="danger">Excluir contato</Button>}
      title="Excluir contato?"
      description="As conversas dele também serão apagadas. Não dá para desfazer."
    >
      <ActionButton reserveWidth variant="danger" icon={<Trash2 size={16} strokeWidth={1.75} absoluteStrokeWidth />} pendingLabel="Excluindo…" successLabel="Contato excluído" onAction={excluir}>Excluir contato</ActionButton>
      <DialogClose asChild><Button variant="ghost" autoFocus>Cancelar</Button></DialogClose>
    </Dialog>
  );
}
