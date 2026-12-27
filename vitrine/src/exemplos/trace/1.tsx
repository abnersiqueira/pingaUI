// Um robô trabalhando
import { Button, Trace, type TraceStep } from "pingaui";
import { useEffect, useState } from "react";

const passos = [
  { id: "ler", title: "Ler a mensagem", duration: 420 },
  { id: "pedido", title: "Buscar o pedido 1042", duration: 1280, detail: "Entregue à transportadora em 22/12, com previsão para 26/12." },
  { id: "responder", title: "Escrever a resposta", duration: 2100 },
];

export default function Exemplo() {
  const [feitos, setFeitos] = useState(1);
  useEffect(() => {
    if (feitos >= passos.length) return;
    const espera = setTimeout(() => setFeitos(feitos + 1), 1800);
    return () => clearTimeout(espera);
  }, [feitos]);
  const steps = passos.map((p, i): TraceStep => i < feitos ? { ...p, status: "success" } : { id: p.id, title: p.title, status: i === feitos ? "running" : "pending" });
  return (
    <div style={{ width: "100%", maxWidth: 440, display: "grid", gap: 12, justifyItems: "start" }}>
      <Trace label="O que o robô está fazendo" steps={steps} style={{ width: "100%" }} />
      <Button size="sm" variant="secondary" disabled={feitos < passos.length} onClick={() => setFeitos(0)}>Rodar de novo</Button>
    </div>
  );
}
