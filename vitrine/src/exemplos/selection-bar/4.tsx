// Presa ao pé da janela, com avisos
import { Button, SelectionBar, toast } from "pingaui";
import { Check, Clock } from "lucide-react";
import { useState } from "react";

const tarefas = ["Ligar para o fornecedor", "Conferir o estoque", "Enviar a proposta", "Marcar a visita", "Revisar o contrato", "Atualizar os preços"];

export default function Exemplo() {
  const [ids, setIds] = useState<string[]>([]);
  return (
    <div style={{ display: "grid", gap: 4, maxWidth: 420, marginInline: "auto" }}>
      {tarefas.map(t => (
        <label key={t} data-row-id={t} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 44 }}>
          <input type="checkbox" checked={ids.includes(t)} onChange={() => setIds(l => (l.includes(t) ? l.filter(i => i !== t) : [...l, t]))} />{t}
        </label>
      ))}
      <Button variant="secondary" onClick={() => toast({ title: "Este aviso não cobre a barra" })}>Mostrar um aviso</Button>
      <SelectionBar
        position="fixed" count={ids.length} noun={["tarefa", "tarefas"]} onClear={() => setIds([])} items={ids.map(t => ({ id: t, label: t }))}
        actions={[
          { id: "concluir", label: "Concluir", icon: <Check />, done: ["concluída", "concluídas"], onAction: () => {}, undo: () => {} },
          { id: "adiar", label: "Adiar", icon: <Clock />, done: ["adiada", "adiadas"], onAction: () => {} },
        ]}
      />
    </div>
  );
}
