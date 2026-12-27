// Avisos que chegam com a tela aberta
import { Button, NotificationCenter, type NotificationItem } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [avisos, setAvisos] = useState<NotificationItem[]>([{ id: "0", title: "Proposta aceita", description: "Clínica Sol aceitou a proposta.", time: "10 min", tone: "success" }]);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Button variant="secondary" onClick={() => setAvisos(l => [{ id: String(l.length), title: `Mensagem nova ${l.length}`, description: "Um cliente está esperando resposta.", time: "agora", tone: "info" }, ...l])}>Simular aviso</Button>
      <NotificationCenter notifications={avisos} onDismiss={a => setAvisos(l => l.filter(x => x.id !== a.id))} />
    </div>
  );
}
