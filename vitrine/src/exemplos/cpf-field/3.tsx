// Desativado e só leitura
import { CpfField } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <CpfField label="Desativado" defaultValue="52998224725" disabled />
      <CpfField label="Só leitura" defaultValue="52998224725" readOnly />
    </div>
  );
}
