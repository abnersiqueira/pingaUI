import type { ReactNode } from "react";
import type { AgentStatus } from "../../ia/situacao";

export type TraceStatus = AgentStatus;

export interface TraceStep {
  /** Único em toda a árvore. */
  id: string;
  title: string;
  status: TraceStatus;
  /** Quando começou, em milissegundos (`Date.now()`). Em andamento ou esperando, mostra o tempo decorrido. */
  startedAt?: number;
  /** Quanto levou, em milissegundos. */
  duration?: number;
  /** O que saiu, em poucas palavras: "3 atrasadas". Fica na linha. */
  result?: ReactNode;
  /** O que o passo disse, ou por que falhou. Aparece ao abrir. */
  detail?: ReactNode;
  /** O que a ferramenta recebeu e o que devolveu. Objeto simples vira lista; o resto, JSON. Aparecem ao abrir. */
  input?: unknown;
  output?: unknown;
  /** Diz qual é a ferramenta. A marca da situação continua ao lado. */
  icon?: ReactNode;
  /** Botão "Repetir", quando falhou, foi cancelado ou ficou sem resposta. */
  onRetry?: () => void | Promise<void>;
  /** Botão "Cancelar", enquanto não termina. */
  onCancel?: () => void | Promise<void>;
  steps?: TraceStep[];
}

export interface TraceLabels {
  pending: string; running: string; success: string; error: string;
  waiting?: string; denied?: string; cancelled?: string; timeout?: string;
  retry?: string; cancel?: string; input?: string; output?: string;
  /** Vem antes da hora em que começou. Só o leitor de tela ouve. */
  since?: string;
  /** Aviso das etapas sem resposta. */
  timeoutHint?: string;
  /** Quando repetir ou cancelar não funciona. */
  actionError?: string;
  /** Quando a entrada ou a saída não cabe inteira. */
  truncated?: string;
  yes?: string; no?: string; empty?: string;
  summary?: (steps: number, time?: string) => string;
  problems?: (steps: number) => string;
  group?: (steps: number) => string;
}

export type TracePart = "summary" | "list" | "step" | "row" | "mark" | "icon" | "title" | "result" | "side" | "content" | "data" | "actions" | "hint";

export type Textos = Required<TraceLabels>;
export type Escolha = Record<string, boolean>;
/** O que vale para todas as linhas e quase nunca muda. */
export interface Comum {
  textos: Textos;
  classes: Partial<Record<TracePart, string>>;
  renderMark?: (step: TraceStep) => ReactNode;
  /** Quantas concluídas ficam à vista. Sem ele, todas. */
  manter?: number;
  abrir: (id: string, aberto: boolean, solta?: boolean) => void;
  agir: (id: string, acao: "onRetry" | "onCancel") => void | Promise<void>;
}
