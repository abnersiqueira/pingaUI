// Menu aberto com o botão direito ou toque longo
import { ContextMenu } from "pingaui";

export default () => (
  <ContextMenu items={[{ id: "abrir", label: "Abrir" }, { id: "renomear", label: "Renomear" }, { id: "excluir", label: "Excluir", destructive: true }]}>
    <div style={{ padding: 32, border: "1px dashed var(--pinga-border-strong)", borderRadius: 14 }}>Clique com o botão direito aqui</div>
  </ContextMenu>
);
