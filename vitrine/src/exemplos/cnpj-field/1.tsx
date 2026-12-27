// Com letras ou só números
import { CnpjField } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <CnpjField label="CNPJ" help="Aceita o formato novo, com letras" />
      <CnpjField label="CNPJ da filial" defaultValue="12ABC34501DE35" />
    </div>
  );
}
