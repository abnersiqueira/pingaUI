// Outro ícone no lugar da seta
import { ActionButton } from "pingaui";
import { Trash2 } from "lucide-react";

export default function Exemplo() {
  return (
    <ActionButton
      variant="danger"
      icon={<Trash2 size={16} strokeWidth={1.75} absoluteStrokeWidth />}
      pendingLabel="Excluindo…"
      successLabel="Excluído"
      onAction={() => new Promise(r => setTimeout(r, 1200))}
    >
      Excluir
    </ActionButton>
  );
}
