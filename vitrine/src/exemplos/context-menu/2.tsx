// Em volta de um cartão com campo e botão
import { Button, ContextMenu, Field } from "pingaui";

export default () => (
  <ContextMenu label="Cartão do cliente" items={[{ id: "abrir", label: "Abrir ficha" }, { id: "copiar", label: "Copiar telefone" }, { id: "arquivar", label: "Arquivar", destructive: true }]}>
    <div style={{ display: "grid", gap: 12, padding: 16, border: "1px solid var(--g-border)", borderRadius: 14 }}>
      <Field label="Observação" name="observacao" />
      <Button variant="secondary">Salvar observação</Button>
    </div>
  </ContextMenu>
);
