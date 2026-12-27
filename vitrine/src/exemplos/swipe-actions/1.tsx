// Linhas que revelam ações ao arrastar para o lado
import { SwipeActions, SwipeActionsRow } from "pingaui";
import { Check, Trash2 } from "lucide-react";

export default () => (
  <SwipeActions label="Conversas">
    {["Ana Souza", "Bruno Lima"].map(nome => (
      <SwipeActionsRow key={nome} label={nome} leading={[{ label: "Marcar como lida", icon: <Check size={18} />, tone: "accent", keepRow: true, onSelect: () => {} }]} trailing={[{ label: "Excluir", icon: <Trash2 size={18} />, tone: "danger", onSelect: () => {} }]}>
        <div style={{ padding: 16 }}>{nome}</div>
      </SwipeActionsRow>
    ))}
  </SwipeActions>
);
