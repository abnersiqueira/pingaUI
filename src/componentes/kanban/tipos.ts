import type { HTMLAttributes, ReactNode } from "react";
import type { Appearance } from "../../pecas/aparencia";
import type { KanbanPlace } from "./mover";
import type { KanbanLabels } from "./textos";

export interface KanbanColumn {
  id: string;
  title: string;
  /** Com este número de cartões, a coluna não aceita mais. */
  limit?: number;
  /** Qualquer cor CSS: marca o título, a barra e o lugar aberto. */
  color?: string;
}
/** O lugar que a IA propõe para um cartão. A pessoa decide: aceitar chama `onMove`, recusar chama `onSuggestionReject`. */
export interface KanbanSuggestion {
  itemId: string;
  /** Coluna de destino. */
  to: string;
  /** Posição na coluna. Sem ela, o topo. */
  index?: number;
  /** Por que mover, em uma frase. */
  reason?: ReactNode;
}
export interface KanbanMove<T> {
  item: T; itemId: string; from: KanbanPlace; to: KanbanPlace;
  /** Veio de uma sugestão aceita. */
  suggestion?: KanbanSuggestion;
  /** É a volta do movimento anterior. */
  undo?: boolean;
}
export interface KanbanSummary {
  /** Já no formato da tela: "R$ 32.200". */
  value: string;
  /** De 0 a 1: quanto da barra se enche. Sem ela, não há barra. */
  share?: number;
}
export type KanbanPart = "columns" | "column" | "header" | "title" | "count" | "summary" | "list" | "card" | "suggestion" | "ghost" | "empty" | "footer" | "add" | "notice";

export interface KanbanProps<T> extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Nome do quadro para o leitor de tela. */
  label: string;
  columns: KanbanColumn[];
  /** Na ordem em que aparecem em cada coluna. */
  items: T[];
  getItemId: (item: T) => string;
  getItemColumn: (item: T) => string;
  /** O nome do cartão nos anúncios. */
  getItemLabel: (item: T) => string;
  /** Com muitos cartões, mantenha a mesma função entre renders: os que não mudaram não são redesenhados. */
  renderItem: (item: T) => ReactNode;
  /** Atualize `items` aqui. Se devolver uma promessa, o cartão espera no lugar novo, e volta se ela falhar. */
  onMove: (move: KanbanMove<T>) => void | Promise<void>;
  canMove?: (item: T, column: string) => boolean;
  /** O quadro de negócios: colunas abertas, cartões com luz e, em tela estreita, uma coluna por vez. Sem ela, colunas em caixas. */
  appearance?: Appearance;
  /** O resumo sob o título, com os cartões que estão na coluna, inclusive o que está na mão. */
  columnSummary?: (column: KanbanColumn, items: T[]) => KanbanSummary | null;
  /** No lugar do título e da contagem. */
  renderColumnHeader?: (column: KanbanColumn, items: T[]) => ReactNode;
  renderColumnFooter?: (column: KanbanColumn, items: T[]) => ReactNode;
  /** No cabeçalho da coluna, à direita. */
  columnActions?: (column: KanbanColumn) => ReactNode;
  /** Mostra "Adicionar cartão" no pé de cada coluna. */
  onAddItem?: (column: KanbanColumn) => void;
  /** Mostra o botão de recolher cada coluna. */
  collapsible?: boolean;
  /** As recolhidas, pelo `id`. */
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  /** Tire da lista a que foi aceita ou recusada. */
  suggestions?: KanbanSuggestion[];
  /** Sem ela, não há como recusar. */
  onSuggestionReject?: (suggestion: KanbanSuggestion) => void;
  /** Oferece desfazer o último movimento salvo, na faixa e por Ctrl+Z. A volta chega em `onMove`, com `undo`. */
  undoable?: boolean;
  /** Sem cartões, mostra o lugar deles; com cartões, só avisa o leitor de tela. */
  loading?: boolean;
  emptyMessage?: ReactNode | ((column: KanbanColumn) => ReactNode);
  /** Altura do quadro. Com ela, cada coluna rola sozinha. */
  height?: number | string;
  labels?: Partial<KanbanLabels>;
  /** Uma classe para cada parte. */
  classNames?: Partial<Record<KanbanPart, string>>;
}
