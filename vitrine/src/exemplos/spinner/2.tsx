// Tamanhos
import { Spinner } from "pingaui";

export default () => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 16 }}>
    <Spinner size="sm" />
    <Spinner size="md" />
    <Spinner size="lg" />
  </div>
);
