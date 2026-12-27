import type { TaskActivityStatus, TaskActivityItem } from "./tipos";

export type TaskActivityEvent = "running" | "failed" | "partial" | "done" | "offline" | "cancelled";
export interface TaskActivityLabels extends Record<TaskActivityStatus, string> {
  /** Nome da lista. */
  title: string;
  cancel: string;
  retry: string;
  dismiss: string;
  /** A pílula com mais de uma tarefa, ou aberta. */
  summary: (tasks: readonly TaskActivityItem[]) => string;
  /** O que o leitor de tela ouve quando tarefas começam, param ou terminam. */
  announce: (event: TaskActivityEvent, tasks: readonly TaskActivityItem[]) => string;
}

const ditos: Record<TaskActivityEvent, readonly [string, string]> = {
  running: ["iniciada", "iniciadas"], failed: ["falhou", "falharam"], partial: ["concluída com falhas", "concluídas com falhas"],
  done: ["concluída", "concluídas"], offline: ["sem conexão", "sem conexão"], cancelled: ["cancelada", "canceladas"],
};
const tarefas = (n: number) => (n === 1 ? "1 tarefa" : `${n} tarefas`);

export const padrao: TaskActivityLabels = {
  title: "Tarefas", cancel: "Cancelar", retry: "Tentar de novo", dismiss: "Dispensar",
  queued: "Na fila", running: "Em andamento", cancelling: "Cancelando…", failed: "Falhou", partial: "Parte falhou", done: "Concluída", offline: "Sem conexão",
  summary: lista => {
    const n = lista.length, conta = (s: TaskActivityStatus) => lista.filter(t => t.status === s).length, falhou = conta("failed"), parte = conta("partial");
    if (parte) return `${tarefas(n)}, ${falhou + parte} com falhas`;
    if (falhou) return `${tarefas(n)}, ${falhou} ${falhou === 1 ? "falhou" : "falharam"}`;
    if (conta("offline")) return `${tarefas(n)}, sem conexão`;
    return conta("done") === n ? `${tarefas(n)} ${ditos.done[n === 1 ? 0 : 1]}` : tarefas(n);
  },
  announce: (evento, lista) => {
    const [t] = lista;
    return lista.length > 1 ? `${tarefas(lista.length)} ${ditos[evento][1]}` : `${t!.title}: ${ditos[evento][0]}${evento !== "running" && t!.detail ? `. ${t!.detail}` : ""}`;
  },
};
