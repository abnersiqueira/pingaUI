// Presença, pela forma e por escrito
import { Avatar, type AvatarStatus } from "pingaui";

const equipe: [string, AvatarStatus, string][] = [["Ana Souza", "online", "Disponível"], ["Bruno Lima", "away", "Em pausa, volta às 14h"], ["Carla Reis", "offline", "Saiu às 11h40"]];

export default () => (
  <ul style={{ display: "grid", gap: 14, margin: 0, padding: 0, listStyle: "none", color: "var(--g-text)", font: "400 14px/1.45 var(--g-font)" }}>
    {equipe.map(([nome, presenca, texto]) => (
      <li key={nome} style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Avatar name={nome} status={presenca} aria-hidden="true" />
        <span><span style={{ display: "block", fontWeight: 500 }}>{nome}</span><span style={{ color: "var(--g-muted)", fontSize: 13 }}>{texto}</span></span>
      </li>
    ))}
  </ul>
);
