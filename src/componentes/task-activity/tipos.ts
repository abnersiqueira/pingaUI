import type { HTMLAttributes } from "react";
import type { TaskActivityLabels } from "./textos";

export type TaskActivityStatus = "queued" | "running" | "cancelling" | "failed" | "partial" | "done" | "offline";
export interface TaskActivityItem {
  id: string;
  title: string;
  /** Uma linha: "1.240 de 3.000", ou por que falhou. */
  detail?: string;
  status: TaskActivityStatus;
  /** De 0 a 100. Sem ele, a tarefa anda sem dizer quanto falta. */
  progress?: number;
  /** O que mais dá para fazer: "Baixar", "Ver as 12 linhas". */
  actions?: readonly { label: string; onAction: () => void }[];
  /** `false`: não dá mais para cancelar. */
  canCancel?: boolean;
  /** `false`: repetir não resolve. */
  canRetry?: boolean;
}

export type TaskActivityPart = "bar" | "pill" | "list" | "row" | "action";
export interface TaskActivityProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  tasks: readonly TaskActivityItem[];
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
  /** A tarefa saiu da lista: a pessoa dispensou, ou a conclusão já foi vista. */
  onDismiss?: (id: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** `inline`: sem vidro próprio, para encaixar em uma barra. */
  placement?: "bottom-end" | "bottom-start" | "inline";
  /** `fixed`: no canto da janela. `absolute`: no canto do elemento posicionado em volta. */
  position?: "fixed" | "absolute";
  labels?: Partial<TaskActivityLabels>;
  classNames?: Partial<Record<TaskActivityPart, string>>;
}
