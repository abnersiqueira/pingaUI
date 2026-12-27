// Muda de situação no lugar
import { Badge, Button, type BadgeTone } from "pingaui";
import { useState } from "react";

const etapas: [string, BadgeTone][] = [["Aberta", "info"], ["Aguardando cliente", "warning"], ["Resolvida", "success"]];

export default function Exemplo() {
  const [etapa, setEtapa] = useState(0);
  const [texto, tom] = etapas[etapa]!;
  return (
    <div style={{ display: "grid", justifyItems: "start", gap: 16, width: 240 }}>
      <Badge tone={tom} dot>{texto}</Badge>
      <Button variant="secondary" onClick={() => setEtapa((etapa + 1) % etapas.length)}>Avançar etapa</Button>
    </div>
  );
}
