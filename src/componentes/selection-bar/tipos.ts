import type { HTMLAttributes, ReactNode, RefObject } from "react";
import type { SelectionBarLabels } from "./textos";

export interface SelectionBarItem {
  id: string;
  label: string;
  /** Onde ele está, quando não está à vista: "página 2". */
  detail?: string;
}
export interface SelectionBarContext {
  /** Os que a ação alcança. `undefined` quando o sistema não informou todos, como em "Selecionar os 340". */
  ids: string[] | undefined;
  /** Só os que falharam da vez anterior. */
  retry: boolean;
}
export interface SelectionBarResult {
  /** Os que não deram certo. A barra conta os dois lados e oferece repetir só estes. */
  failed?: readonly string[];
  undo?: () => void | Promise<unknown>;
  /** No lugar da frase pronta. */
  message?: string;
}
export interface SelectionBarAction {
  id: string;
  label: string;
  icon?: ReactNode;
  /** `primary` vale para uma só. `danger` fica por último, separada. */
  tone?: "neutral" | "primary" | "danger";
  /** Com uma promessa, a barra mostra o andamento e o resultado. */
  onAction: (context: SelectionBarContext) => void | SelectionBarResult | Promise<void | SelectionBarResult>;
  /** Pergunta antes, na própria barra. `true` usa a pergunta pronta. */
  confirm?: boolean | string | ((count: number) => string);
  /** Singular e plural do que acontece: ["arquivado", "arquivados"]. */
  done?: readonly [string, string];
  undo?: () => void | Promise<unknown>;
  /** Os selecionados que ela alcança. Sem isto, todos. */
  affects?: readonly string[];
  /** Por que os outros ficam de fora: "já estão". */
  reason?: string | ((excluded: number) => string);
}

export type SelectionBarPart = "bar" | "count" | "action" | "clear" | "panel";
export interface SelectionBarProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  count: number;
  /** Singular e plural: ["cliente", "clientes"]. */
  noun: readonly [string, string];
  actions: readonly SelectionBarAction[];
  onClear: () => void;
  /** Quantos existem ao todo. Com `onSelectAll`, mostra "Selecionar os 340". */
  total?: number;
  onSelectAll?: () => void | Promise<unknown>;
  /** Os selecionados, também os que não estão à vista. A contagem passa a abrir a lista deles. */
  items?: readonly SelectionBarItem[];
  onRemoveItem?: (id: string) => void;
  /** Painel próprio, no lugar da lista. */
  renderItems?: () => ReactNode;
  /** A caixa em volta de uma lista que rola por dentro, como a DataTable, com a barra dentro dela. Sem isto, a barra ocupa lugar no fim da lista. */
  container?: RefObject<HTMLElement | null>;
  /** `sticky`: presa ao pé da lista. `fixed`: presa ao pé da janela. */
  position?: "sticky" | "fixed";
  /** Leva o foco à barra e o devolve. `null` desliga. */
  shortcut?: string | null;
  labels?: Partial<SelectionBarLabels>;
  classNames?: Partial<Record<SelectionBarPart, string>>;
}
