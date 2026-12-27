// Desativado e somente leitura
import { Field } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <Field label="Plano" value="Profissional" disabled />
      <Field label="Código da conta" value="TK-2041" readOnly />
    </div>
  );
}
