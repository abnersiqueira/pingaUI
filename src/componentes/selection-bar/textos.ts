export interface SelectionBarLabels {
  /** Nome da barra para o leitor de tela. */
  region: string;
  /** A contagem à vista. `amount` já vem com separador de milhar. */
  count: (amount: string, noun: string) => string;
  /** O mesmo, falado. */
  announce: (amount: string, noun: string) => string;
  hint: (shortcut: string) => string;
  cleared: string;
  showItems: string; items: string; failedItems: string;
  remove: (item: string) => string;
  others: (amount: string) => string;
  clear: string;
  selectAll: (total: string) => string;
  /** O menu com o resto das ações, e o mesmo menu quando nenhuma cabe na barra. */
  more: string; actions: string;
  confirm: (action: string, amount: string, noun: string) => string;
  cancel: string; running: string;
  done: (amount: string, noun: string, done?: string) => string;
  partial: (succeeded: number, failed: number, done?: string) => string;
  excluded: (count: number, done?: string, reason?: string) => string;
  error: (action: string) => string;
  retry: string; undo: string; undone: string; close: string;
}
export const numero = (n: number) => n.toLocaleString("pt-BR");
export const padrao: SelectionBarLabels = {
  region: "Ações da seleção",
  count: (n, nome) => `${n} ${nome}`,
  announce: (n, nome) => `${n} ${nome} na seleção`,
  hint: tecla => `${tecla} leva às ações.`,
  cleared: "Seleção limpa",
  showItems: "Ver a lista", items: "Itens selecionados", failedItems: "Itens que falharam",
  remove: item => `Tirar ${item} da seleção`,
  others: n => `e mais ${n}`,
  clear: "Limpar seleção",
  selectAll: total => `Selecionar os ${total}`,
  more: "Mais", actions: "Ações",
  confirm: (acao, n, nome) => `${acao} ${n} ${nome}?`,
  cancel: "Cancelar", running: "Aguarde…",
  done: (n, nome, feito) => (feito ? `${n} ${nome} ${feito}` : `Feito em ${n} ${nome}`),
  partial: (certos, falhas, feito) => `${certos ? `${numero(certos)} ${feito ?? (certos === 1 ? "concluído" : "concluídos")}, ` : ""}${numero(falhas)} ${falhas === 1 ? "falhou" : "falharam"}`,
  excluded: (n, feito, motivo) => `${numero(n)} ${feito ? `${n === 1 ? "não pode ser" : "não podem ser"} ${feito}` : n === 1 ? "fica de fora" : "ficam de fora"}${motivo ? `: ${motivo}` : ""}`,
  error: acao => `Não foi possível concluir “${acao}”. Tente de novo.`,
  retry: "Tentar de novo", undo: "Desfazer", undone: "Desfeito", close: "Fechar",
};
