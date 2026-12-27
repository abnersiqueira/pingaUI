// Entre dois blocos
import { Separator } from "pingaui";

export default () => (
  <div style={{ display: "grid", gap: 16, width: "100%", maxWidth: 360 }}>
    <span>Dados do cliente</span>
    <Separator />
    <span>Endereço</span>
  </div>
);
