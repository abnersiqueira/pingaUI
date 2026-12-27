// Com dono, situação e uma ação
import { Avatar, Badge, Button, Card } from "pingaui";

const balao = { margin: 0, padding: "8px 12px", borderRadius: "calc(10px * var(--g-round))", background: "var(--g-surface)", color: "var(--g-text)", font: "400 13px/1.45 var(--g-font)" };

const modelos = [
  { titulo: "Boas-vindas", texto: "Primeira mensagem de quem chega pelo anúncio.", previa: "Oi, Júlia! Vi que você veio pelo anúncio. Posso ajudar com o quê?", dono: "Ana Souza", quando: "Editado há 2 h", situacao: <Badge tone="success" dot>No ar</Badge> },
  { titulo: "Cobrança do dia 10", texto: "Lembrete com o boleto, três dias antes de vencer.", previa: "Paulo, seu boleto de R$ 318,90 vence na sexta. Quer o código por aqui?", dono: "Bruno Lima", quando: "Editado ontem", situacao: <Badge dot>Rascunho</Badge> },
];

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 16 }}>
    {modelos.map(m => (
      <Card key={m.titulo} title={m.titulo} description={m.texto} avatar={<Avatar name={m.dono} size="sm" aria-hidden="true" />} meta={m.dono} status={m.quando}
        media={<div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: 10, width: "100%", padding: 16, boxSizing: "border-box" }}>{m.situacao}<p style={balao}>{m.previa}</p></div>} action={<Button size="sm" variant="secondary">Abrir</Button>} />
    ))}
  </div>
);
