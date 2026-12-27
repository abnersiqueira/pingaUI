export interface KanbanLabels {
  /** Nome do botão que pega o cartão. */
  handle: (item: string) => string;
  instructions: string;
  count: (count: number, limit?: number) => string;
  picked: (item: string) => string;
  moved: (item: string, column: string, position: number, total: number) => string;
  dropped: (item: string, column: string) => string;
  canceled: (item: string, column: string) => string;
  failed: (item: string, column: string) => string;
  loading: string;
  add: string;
  /** Nome do botão de adicionar, para o leitor de tela. Comece pelo texto de `add`. */
  addTo: (column: string) => string;
  collapse: (column: string) => string;
  expand: (column: string) => string;
  suggestion: (item: string) => string;
  suggestionAccept: (column: string) => string;
  suggestionReject: string;
  /** Quando a coluna sugerida está cheia ou `canMove` recusa. */
  suggestionBlocked: (column: string) => string;
  /** Na faixa, depois de um movimento salvo. */
  done: (item: string, column: string) => string;
  undo: string;
  /** Lido depois do anúncio de um movimento que se pode desfazer. */
  undoHint: string;
  retry: string;
  close: string;
  /** Título da faixa que move sem arrastar. */
  moveTo: (item: string) => string;
  cancel: string;
}

export const padrao: KanbanLabels = {
  handle: item => `Mover ${item}`,
  instructions: "Enter pega o cartão. As setas o movem, Enter solta e Esc devolve. Com o cartão pego, também dá para apertar a coluna de destino.",
  count: (n, limite) => (limite === undefined ? String(n) : `${n} de ${limite}`),
  picked: item => `${item} na mão. Use as setas ou aperte uma coluna.`,
  moved: (item, coluna, posicao, total) => `${item} em ${coluna}, posição ${posicao} de ${total}.`,
  dropped: (item, coluna) => `${item} solto em ${coluna}.`,
  canceled: (item, coluna) => `${item} voltou para ${coluna}.`,
  failed: (item, coluna) => `Não foi possível mover ${item}. O cartão voltou para ${coluna}.`,
  loading: "Carregando",
  add: "Adicionar cartão",
  addTo: coluna => `Adicionar cartão em ${coluna}`,
  collapse: coluna => `Recolher ${coluna}`,
  expand: coluna => `Abrir ${coluna}`,
  suggestion: item => `Sugestão da IA para ${item}`,
  suggestionAccept: coluna => `Mover para ${coluna}`,
  suggestionReject: "Agora não",
  suggestionBlocked: coluna => `${coluna} não aceita este cartão agora.`,
  done: (item, coluna) => `${item} foi para ${coluna}`,
  undo: "Desfazer",
  undoHint: "Ctrl+Z desfaz.",
  retry: "Tentar de novo",
  close: "Fechar",
  moveTo: item => `Mover ${item} para`,
  cancel: "Cancelar",
};
