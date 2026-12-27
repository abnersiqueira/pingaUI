// Em um formulário
import { ActionButton, Field } from "pingaui";

export default function Exemplo() {
  return (
    <form style={{ display: "grid", gap: 16, width: 320 }}>
      <Field label="Empresa" name="empresa" required />
      <Field label="Site" name="site" type="url" placeholder="https://" />
      <ActionButton type="submit" onAction={() => new Promise(r => setTimeout(r, 1200))}>
        Salvar empresa
      </ActionButton>
    </form>
  );
}
