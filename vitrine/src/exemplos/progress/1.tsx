// Em andamento, quase no fim e concluído
import { Progress } from "pingaui";

export default () => (
  <div style={{ display: "grid", gap: 20, width: "100%", maxWidth: 320 }}>
    <Progress label="Importando 1.240 clientes" value={794} max={1240} showValue />
    <Progress label="Enviando contrato.pdf" value={96} showValue />
    <Progress label="Cópia de segurança" value={100} showValue />
  </div>
);
