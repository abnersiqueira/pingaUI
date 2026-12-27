// Na vertical
import { Button, Separator } from "pingaui";

export default () => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8 }}>
    <Button size="sm" variant="ghost">Responder</Button>
    <Separator orientation="vertical" />
    <Button size="sm" variant="ghost">Transferir</Button>
    <Separator orientation="vertical" />
    <Button size="sm" variant="ghost">Encerrar</Button>
  </div>
);
