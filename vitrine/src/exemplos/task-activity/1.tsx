// Trabalhando na lista enquanto três tarefas andam
import { Button, DataTable, TaskActivity, SelectionBar, type Column, type TaskActivityItem } from "pingaui";
import { FileUp, Send } from "lucide-react";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

interface Cliente { id: string; nome: string; cidade: string; pedidos: number; saldo: string }

const nomes = ["Padaria Aurora", "Oficina do Beto", "Clínica Vida Nova", "Mercado São Jorge", "Studio Lume", "Escola Girassol", "Pet Shop Amigo Fiel", "Farmácia Central"];
const clientes: Cliente[] = Array.from({ length: 60 }, (_, i) => ({ id: `${i + 1}`, nome: `${nomes[i % 8]} ${i + 1}`, cidade: ["Recife", "Curitiba", "Goiânia"][i % 3]!, pedidos: 3 + (i * 7) % 40, saldo: `R$ ${(120 + (i * 137) % 900).toLocaleString("pt-BR")},00` }));
const colunas: Column<Cliente>[] = [{ key: "nome", header: "Cliente" }, { key: "cidade", header: "Cidade" }, { key: "pedidos", header: "Pedidos" }, { key: "saldo", header: "A receber" }];
const id = (c: Cliente) => c.id;

const importar: TaskActivityItem = { id: "importar", title: "Importar clientes", status: "running", progress: 12 };
const enviar: TaskActivityItem = { id: "enviar", title: "Enviar aviso de férias", status: "queued" };
const relatorio: TaskActivityItem = { id: "relatorio", title: "Relatório de vendas", detail: "Somando 14 mil pedidos", status: "running" };

/** Faz de conta que é o servidor. O envio cai uma vez; ao tentar de novo, continua de onde parou. */
function passo(t: TaskActivityItem, caiu: Set<string>): TaskActivityItem | null {
  if (t.status === "cancelling") return null;
  if (t.status === "queued") return { ...t, status: "running", progress: 0 };
  if (t.status !== "running") return t;
  if (t.id === "relatorio") return Math.random() < 0.04 ? { ...t, status: "done", detail: "PDF de 18 páginas", actions: [{ label: "Baixar", onAction: () => {} }] } : t;
  const progress = Math.min(100, (t.progress ?? 0) + (t.id === "importar" ? 1.6 : 3)), total = t.id === "importar" ? 3000 : 340;
  if (t.id === "enviar" && progress > 40 && !caiu.has(t.id)) { caiu.add(t.id); return { ...t, status: "failed", detail: "o e-mail não respondeu. 136 já foram" }; }
  return { ...t, progress, detail: `${Math.round(total * progress / 100).toLocaleString("pt-BR")} de ${total.toLocaleString("pt-BR")}`, status: progress === 100 ? "done" : "running" };
}

/** O estado mora aqui, longe da tabela: ela não é desenhada de novo a cada passo. */
function Atividade({ tarefas, mudar }: { tarefas: TaskActivityItem[]; mudar: Dispatch<SetStateAction<TaskActivityItem[]>> }) {
  const [vivas, setVivas] = useState(tarefas), caiu = useRef(new Set<string>());
  const [vistas, setVistas] = useState(tarefas);
  if (vistas !== tarefas) { setVistas(tarefas); setVivas([...vivas, ...tarefas.filter(t => !vivas.some(v => v.id === t.id))]); }
  useEffect(() => {
    const relogio = setInterval(() => setVivas(l => (l.length ? l.flatMap(t => passo(t, caiu.current) ?? []) : l)), 400);
    return () => clearInterval(relogio);
  }, []);
  const trocar = (qual: string, novo: Partial<TaskActivityItem>) => setVivas(l => l.map(t => (t.id === qual ? { ...t, ...novo } : t)));
  return (
    <TaskActivity
      position="absolute" tasks={vivas}
      onCancel={qual => trocar(qual, { status: "cancelling", detail: undefined })}
      onRetry={qual => trocar(qual, { status: "running", detail: "Continuando de onde parou" })}
      onDismiss={qual => { setVivas(l => l.filter(t => t.id !== qual)); mudar(l => l.filter(t => t.id !== qual)); }}
    />
  );
}

export default function Exemplo() {
  const [tarefas, setTarefas] = useState([importar, relatorio, enviar]), [ids, setIds] = useState<string[]>([]), caixa = useRef<HTMLDivElement>(null);
  const comecar = (nova: TaskActivityItem) => setTarefas(l => [...l.filter(t => t.id !== nova.id), { ...nova, id: `${nova.id}-${Date.now()}` }]);
  return (
    <div style={{ display: "grid", gap: 12, width: "100%", minWidth: 0 }}>
      <Button size="sm" variant="secondary" onClick={() => comecar(importar)} style={{ justifySelf: "start" }}><FileUp size={16} aria-hidden="true" />Importar planilha</Button>
      <div ref={caixa} style={{ position: "relative", minWidth: 0 }}>
        <DataTable label="Clientes" columns={colunas} rows={clientes} getRowId={id} height={460} selectable selectedIds={ids} onSelectedIdsChange={setIds} />
        <SelectionBar container={caixa} count={ids.length} noun={["cliente", "clientes"]} onClear={() => setIds([])} actions={[{ id: "enviar", label: "Enviar aviso", icon: <Send />, onAction: () => { comecar({ ...enviar, title: `Enviar aviso a ${ids.length}` }); setIds([]); } }]} />
        <Atividade tarefas={tarefas} mudar={setTarefas} />
      </div>
    </div>
  );
}
