// Com texto no meio
import { Button, Separator } from "pingaui";

export default () => (
  <div style={{ display: "grid", gap: 16, width: "100%", maxWidth: 360 }}>
    <Button>Entrar com e-mail</Button>
    <Separator>ou</Separator>
    <Button variant="secondary">Entrar com o Google</Button>
  </div>
);
