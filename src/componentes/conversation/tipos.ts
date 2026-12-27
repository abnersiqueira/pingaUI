import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { ResponseStatus } from "../../ia/situacao";
import type { Appearance } from "../../pecas/aparencia";

/** `operator` é a pessoa que atende; `system`, um aviso no meio da conversa. */
export type ConversationRole = "user" | "assistant" | "operator" | "system";
export type ConversationSide = "start" | "end";
export type ConversationPart =
  | "header" | "list" | "older" | "day" | "message" | "avatar" | "author" | "content" | "footer" | "notice" | "jump" | "composer" | "moments" | "moment";

/** `handoff`: a IA passou para uma pessoa, ou de volta. */
export type ConversationMomentKind = "handoff" | "approval" | "note" | "file" | "unread";
export interface ConversationMoment {
  id: string;
  /** A mensagem onde aconteceu. Enquanto ela não estiver em `messages`, o momento não aparece. */
  messageId: string;
  label: string;
  kind: ConversationMomentKind;
}

export interface ConversationMessage {
  /** Pode trocar do provisório para o definitivo: a linha continua a mesma. */
  id: string;
  role: ConversationRole;
  content: string;
  createdAt: Date | string | number;
  author?: { name: string; avatar?: string };
  /** Padrão: `success`. */
  status?: ResponseStatus;
  /** `index` começa em 0. */
  version?: { index: number; count: number };
  feedback?: "up" | "down";
}

export interface ConversationLabels {
  user: string; assistant: string; operator: string; system: string;
  messages: string; empty: string; loading: string; loadError: string; refreshError: string; retry: string;
  loadOlder: string; loadingOlder: string; olderError: string; start: string;
  today: string; yesterday: string;
  /** Qualquer outro dia. */
  day: (date: Date, thisYear: boolean) => string;
  time: (date: Date) => string;
  newMessages: (count: number) => string; arriving: string; toEnd: string;
  responding: string; ready: string; failed: string; cancelled: string; interrupted: string; truncated: string; continue: string;
  sending: string; notSent: string; resend: string;
  copy: string; copied: string; copyError: string;
  edit: string; editField: string; save: string; saving: string; cancel: string; saveError: string;
  regenerate: string; good: string; bad: string;
  version: (number: number, count: number) => string; previousVersion: string; nextVersion: string;
  search: string; searchCount: (number: number, count: number) => string; noResults: string;
  previousResult: string; nextResult: string; closeSearch: string;
  moments: string; match: string;
  /** Quantos momentos não couberam na dica. */
  moreMoments: (count: number) => string;
}

export interface ConversationHandle {
  scrollToEnd: () => void;
  scrollToMessage: (id: string) => void;
  openSearch: () => void;
  /** Leva o foco à entrada ou, sem uma que aceite texto, às mensagens. */
  focus: () => void;
}

export interface ConversationProps<M extends ConversationMessage = ConversationMessage> extends Omit<HTMLAttributes<HTMLElement>, "title" | "children"> {
  /** Trocar reinicia a rolagem e a contagem de novas. */
  conversationId: string;
  /** Só o caminho visível, da mais antiga para a mais nova. */
  messages: readonly M[];
  /** Nome da região para o leitor de tela. */
  label?: string;
  title?: ReactNode;
  /** No cabeçalho, à direita. */
  actions?: ReactNode;
  /** A entrada de mensagem, no pé. */
  composer?: ReactNode;
  /** De quem está usando: as mensagens dele ficam no fim da linha, podem ser editadas e levam ao fim ao chegar. */
  ownRole?: ConversationRole;

  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: ReactNode;
  /** `false` diz que o começo da conversa já está na tela; sem a propriedade, nada aparece no topo. */
  hasOlder?: boolean;
  loadingOlder?: boolean;
  olderError?: unknown;
  onLoadOlder?: () => void;

  /** Se devolver uma promessa que falha, o texto editado continua na tela. */
  onEdit?: (id: string, content: string) => void | Promise<void>;
  onRegenerate?: (id: string) => void;
  /** Continuar uma resposta cortada pelo limite. */
  onContinue?: (id: string) => void;
  /** Reenviar a mensagem própria que falhou. */
  onResend?: (id: string) => void;
  onVersionChange?: (id: string, index: number) => void;
  onFeedback?: (id: string, value: "up" | "down") => void;
  copyable?: boolean;
  /** Botão de busca. Padrão: acima de 100 mensagens, quando o Ctrl+F deixa de achar tudo. */
  search?: boolean;
  controls?: Ref<ConversationHandle>;
  /** Marcas na borda da área que rola, na posição de cada momento. Os achados da busca entram sozinhos. Sem a propriedade, não há trilho. */
  moments?: readonly ConversationMoment[];

  /** `mixed`: a IA em texto corrido, e as pessoas em balão. */
  variant?: "mixed" | "bubbles" | "text";
  sides?: Partial<Record<ConversationRole, ConversationSide>>;
  avatars?: boolean;
  appearance?: Appearance;
  /** `floating`: o cabeçalho e a entrada flutuam em vidro, e as mensagens rolam por baixo. `docked`: ficam fora da área que rola, sólidos. */
  chrome?: "floating" | "docked";
  classNames?: Partial<Record<ConversationPart, string>>;
  labels?: Partial<ConversationLabels>;

  /** Conteúdo da mensagem. Padrão: texto simples. Mantenha a função estável: ao mudar, as linhas à vista redesenham. */
  renderMessage?: (message: M) => ReactNode;
  renderAvatar?: (message: M) => ReactNode;
  /** Ações a mais, no pé de cada mensagem. */
  renderActions?: (message: M) => ReactNode;
  renderDay?: (day: Date) => ReactNode;
  /** O texto da mensagem para copiar, buscar e anunciar. Padrão: `content`. */
  getText?: (message: M) => string;
  /** Altura provável de uma mensagem em px, antes de ela aparecer. Ajuda a barra de rolagem quando o conteúdo é próprio. */
  estimateHeight?: (message: M) => number;
}
