// Digite, cole ou apague
import { CpfField } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <CpfField label="CPF" help="Para emitir a nota" />
      <CpfField label="CPF do responsável" defaultValue="52998224725" />
    </div>
  );
}
