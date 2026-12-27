// Ao lado de um texto
import { Spinner } from "pingaui";

// O texto já diz o que acontece: o indicador fica sem rótulo.
export default () => (
  <p role="status" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, margin: 0 }}>
    <Spinner size="sm" /> Buscando o endereço…
  </p>
);
