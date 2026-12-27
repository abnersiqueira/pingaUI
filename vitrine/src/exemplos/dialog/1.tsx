// Com campo e ação
import { ActionButton, Button, Dialog, Field } from "pingaui";

export default function Exemplo() {
  return (
    <Dialog
      trigger={<Button>Abrir janela</Button>}
      title="Encerrar conversa"
      description="Ela sai da fila de atendimento."
    >
      <Field label="Motivo" />
      <ActionButton onAction={() => new Promise(r => setTimeout(r, 1200))}>Encerrar conversa</ActionButton>
    </Dialog>
  );
}
