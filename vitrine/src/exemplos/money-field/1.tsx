// Digite como se escreve
import { MoneyField } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <MoneyField label="Mensalidade" help="1500 é R$ 1.500" />
      <MoneyField label="Limite" defaultValue={1234.5} />
    </div>
  );
}
