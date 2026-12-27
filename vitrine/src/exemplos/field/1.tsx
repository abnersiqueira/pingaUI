// Ajuda e erro
import { Field } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <Field label="Nome" help="Como aparece no contrato" />
      <Field label="E-mail" defaultValue="ana@" error="Complete o e-mail, como ana@empresa.com" />
    </div>
  );
}
