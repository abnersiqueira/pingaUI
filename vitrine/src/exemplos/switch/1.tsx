// Preferências, com o efeito de cada uma escrito
import { Switch } from "pingaui";

const preferencias = [
  { nome: "Respostas automáticas", efeito: "O robô responde fora do horário", ligada: true },
  { nome: "Som de mensagem nova", efeito: "Só quando esta aba está em segundo plano" },
  { nome: "Transferir sem perguntar", efeito: "Definido pela empresa", travada: true },
];

export default () => (
  <div style={{ display: "grid", gap: 12, color: "var(--g-text)", font: "400 14px/1.45 var(--g-font)" }}>
    {preferencias.map(({ nome, efeito, ligada, travada }) => (
      <div key={nome} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
        <span><span style={{ display: "block", fontWeight: 500 }}>{nome}</span><span style={{ color: "var(--g-muted)", fontSize: 13 }}>{efeito}</span></span>
        <Switch aria-label={nome} defaultChecked={ligada} disabled={travada} />
      </div>
    ))}
  </div>
);
