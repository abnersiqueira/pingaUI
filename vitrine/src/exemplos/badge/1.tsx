// Cada situação tem uma forma, além da cor
import { Badge } from "pingaui";

const linha = { display: "flex", flexWrap: "wrap", gap: 8 } as const;

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
    <div style={linha}>
      <Badge dot>Rascunho</Badge>
      <Badge tone="info" dot>Aberta</Badge>
      <Badge tone="warning" dot>Pendente</Badge>
      <Badge tone="success" dot>Resolvida</Badge>
      <Badge tone="danger" dot>Em atraso</Badge>
    </div>
    <div style={linha}>
      <Badge color="violet" variant="outline">VIP</Badge>
      <Badge color="teal">Atacado</Badge>
      <Badge color="rose">Troca</Badge>
      <Badge pill>12</Badge>
    </div>
  </div>
);
