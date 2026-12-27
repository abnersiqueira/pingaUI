// Pilha de cartões para decidir um por vez
import { CardStack } from "pingaui";

const candidatos = [
  { id: "1", nome: "Ana Souza", vaga: "Atendimento", cidade: "Recife", anos: "4 anos", nota: "Coordenou um time de 6 pessoas e escreveu o roteiro de treinamento." },
  { id: "2", nome: "Bruno Lima", vaga: "Atendimento", cidade: "Curitiba", anos: "2 anos", nota: "Trabalhou no plantão da noite e fala espanhol." },
  { id: "3", nome: "Carla Dias", vaga: "Suporte técnico", cidade: "Belém", anos: "7 anos", nota: "Cuidava dos chamados mais difíceis e das instalações." },
];
const apagado = { color: "var(--g-muted)", fontSize: 13 };

export default () => (
  <CardStack
    label="Triagem de candidatos" items={candidatos} getKey={c => c.id} getLabel={c => c.nome}
    renderCard={c => (
      <div style={{ boxSizing: "border-box", height: "100%", padding: 20, display: "flex", flexDirection: "column", gap: 4 }}>
        <strong style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.015em" }}>{c.nome}</strong>
        <span style={apagado}>{c.vaga}</span>
        <p style={{ margin: "10px 0 0", fontSize: 14, lineHeight: 1.5 }}>{c.nota}</p>
        <span style={{ ...apagado, marginTop: "auto" }}>{c.cidade}, {c.anos} de experiência</span>
      </div>
    )}
  />
);
