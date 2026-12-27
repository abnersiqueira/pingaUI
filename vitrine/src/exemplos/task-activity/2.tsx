// Todos os estados
import { TaskActivity, type TaskActivityProps, type TaskActivityItem } from "pingaui";
import type { ReactNode } from "react";

const nada = () => {};
const estados: TaskActivityItem[] = [
  { id: "fila", title: "Publicar catálogo", status: "queued" },
  { id: "andando", title: "Importar clientes", detail: "1.240 de 3.000", status: "running", progress: 41 },
  { id: "sem-conta", title: "Relatório de vendas", detail: "Somando 14 mil pedidos", status: "running" },
  { id: "cancelando", title: "Enviar aviso de férias", status: "cancelling" },
  { id: "falhou", title: "Importar produtos", detail: "falta a coluna preço", status: "failed" },
  { id: "parte", title: "Enviar cobranças", detail: "12 de 340 sem e-mail", status: "partial", actions: [{ label: "Ver", onAction: nada }] },
  { id: "caiu", title: "Copiar fotos", detail: "continua quando voltar", status: "offline", progress: 68 },
  { id: "pronta", title: "Exportar contatos", detail: "2.918 linhas", status: "done", actions: [{ label: "Baixar", onAction: nada }] },
];
const Caso = ({ nome, altura = 64, children }: { nome: string; altura?: number; children: ReactNode }) => (
  <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
    <span style={{ color: "var(--g-muted)", font: "400 13px/1.4 var(--g-font)" }}>{nome}</span>
    <div style={{ position: "relative", height: altura, border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)" }}>{children}</div>
  </div>
);
const Peca = (props: Partial<TaskActivityProps>) => <TaskActivity position="absolute" tasks={estados} onCancel={nada} onRetry={nada} style={{ "--g-task-activity-gap": "11px" } as React.CSSProperties} {...props} />;

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 20, width: "100%", maxWidth: 800, alignItems: "start" }}>
    <Caso nome="Aberta: cinco linhas, e o resto rola" altura={352}><Peca defaultOpen tasks={estados.slice(3)} /></Caso>
    <Caso nome="Aberta, em andamento" altura={352}><Peca defaultOpen tasks={estados.slice(0, 4)} /></Caso>
    <Caso nome="Várias, com falha"><Peca tasks={estados.slice(0, 5)} /></Caso>
    <Caso nome="Várias, sem falha"><Peca tasks={estados.slice(0, 3)} /></Caso>
    {estados.map(t => <Caso key={t.id} nome={{ queued: "Na fila", running: t.progress ? "Com porcentagem" : "Sem porcentagem", cancelling: "Cancelando", failed: "Falhou", partial: "Parte falhou", offline: "Sem conexão", done: "Concluída" }[t.status]}><Peca tasks={[t]} /></Caso>)}
  </div>
);
