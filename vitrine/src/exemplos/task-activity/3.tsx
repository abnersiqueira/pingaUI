// Encaixada na StickyBar
import { Button, Input, TaskActivity, StickyBar, Textarea, type TaskActivityItem } from "pingaui";
import { useEffect, useState } from "react";

const campos = ["Nome da campanha", "Assunto", "Remetente", "Página de destino", "Responsável"];
const inicio: TaskActivityItem[] = [
  { id: "fotos", title: "Enviar 24 fotos", status: "running", progress: 30 },
  { id: "lista", title: "Conferir a lista de contatos", detail: "3 e-mails repetidos", status: "partial", actions: [{ label: "Ver", onAction: () => {} }] },
];

export default function Exemplo() {
  const [tarefas, setTarefas] = useState(inicio);
  useEffect(() => {
    const relogio = setInterval(() => setTarefas(l => l.map(t => (t.status !== "running" ? t : (t.progress ?? 0) >= 99 ? { ...t, status: "done", progress: 100 } : { ...t, progress: (t.progress ?? 0) + 1 }))), 600);
    return () => clearInterval(relogio);
  }, []);
  const tirar = (id: string) => setTarefas(l => l.filter(t => t.id !== id));
  const publicar = () => setTarefas(l => [...l, { id: `publicar-${Date.now()}`, title: "Publicar campanha", status: "running", canCancel: false }]);
  return (
    <div style={{ width: "100%", maxWidth: 620, height: 460, overflow: "auto", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-surface)" }}>
      <div style={{ display: "grid", gap: 16, padding: 20 }}>
        {campos.map(nome => <Input key={nome} label={nome} />)}
        <Textarea label="Mensagem" />
      </div>
      <StickyBar side="bottom" title="Campanha" end={<>
        <TaskActivity placement="inline" tasks={tarefas} onCancel={tirar} onRetry={id => setTarefas(l => l.map(t => (t.id === id ? { ...t, status: "running", detail: undefined, actions: undefined } : t)))} onDismiss={tirar} />
        <Button size="sm" disabled={tarefas.some(t => t.id.startsWith("publicar"))} onClick={publicar}>Publicar</Button>
      </>} />
    </div>
  );
}
