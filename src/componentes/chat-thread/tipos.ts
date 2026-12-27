export interface ChatParticipant {
  id: string;
  name: string;
  /** Endereço da foto. */
  avatar?: string;
}
export interface ChatAttachment {
  id: string;
  name: string;
  kind: "image" | "file";
  url?: string;
  /** Em bytes. */
  size?: number;
  /** Com a altura, a foto guarda o lugar antes de chegar. */
  width?: number;
  height?: number;
  alt?: string;
}
export interface ChatReaction { emoji: string; count: number; mine?: boolean }
export type ChatMessageStatus = "sending" | "sent" | "delivered" | "read" | "failed";
export interface ChatMessage {
  id: string;
  authorId: string;
  text?: string;
  createdAt: Date | string | number;
  attachments?: ChatAttachment[];
  reactions?: ChatReaction[];
  status?: ChatMessageStatus;
}
export interface ChatDraft { text: string; files: File[] }
export interface ChatComposerLabels {
  send?: string;
  attach?: string;
  attachments?: string;
  removeFile?: (name: string) => string;
}
export interface ChatThreadLabels extends ChatComposerLabels {
  sending?: string;
  sent?: string;
  delivered?: string;
  read?: string;
  failed?: string;
  retry?: string;
  readBy?: (names: string[]) => string;
  today?: string;
  yesterday?: string;
  typing?: (names: string[]) => string;
  newMessages?: (count: number) => string;
  jumpToLatest?: string;
  unknownAuthor?: string;
  addReaction?: string;
  reactions?: string;
  reactWith?: (emoji: string) => string;
  reactionCount?: (emoji: string, count: number, includesYou: boolean) => string;
}

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });
export const padrao: Required<ChatThreadLabels> = {
  send: "Enviar", attach: "Anexar arquivos", attachments: "Anexos", removeFile: nome => `Remover ${nome}`,
  sending: "Enviando…", sent: "Enviada", delivered: "Entregue", read: "Lida", failed: "Não entregue", retry: "Tentar de novo", readBy: nomes => `Lida por ${lista.format(nomes)}`,
  today: "Hoje", yesterday: "Ontem", typing: nomes => `${lista.format(nomes)} ${nomes.length === 1 ? "está" : "estão"} digitando`,
  newMessages: n => (n === 1 ? "1 nova mensagem" : `${n} novas mensagens`), jumpToLatest: "Ir para o fim", unknownAuthor: "Desconhecido",
  addReaction: "Adicionar reação", reactions: "Reações", reactWith: emoji => `Reagir com ${emoji}`, reactionCount: (emoji, n, voce) => `${emoji} ${n}${voce ? ", incluindo você" : ""}`,
};

export function formatBytes(bytes = 0) {
  const [n, unidade, casas] = bytes < 1024 ? [bytes, "B", 0] as const : bytes < 1024 ** 2 ? [bytes / 1024, "KB", 0] as const : bytes < 1024 ** 3 ? [bytes / 1024 ** 2, "MB", 1] as const : [bytes / 1024 ** 3, "GB", 1] as const;
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: casas })} ${unidade}`;
}
