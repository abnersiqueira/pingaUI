export interface PeekLabels {
  /** Onde o item está na lista. Sem `total`, a lista não sabe quantos são. */
  position: (index: number, total?: number) => string;
  /** Dito uma vez, ao abrir pelo teclado. */
  hint: string;
  open: string; close: string;
  /** No toque, os botões que trocam de item. */
  previous: string; next: string;
  loading: string; error: string; retry: string; empty: string; denied: string;
}
const formato = new Intl.NumberFormat("pt-BR"), numero = (n: number) => formato.format(n);
export const padrao: PeekLabels = {
  position: (n, total) => (total ? `${numero(n)} de ${numero(total)}` : `Item ${numero(n)}`),
  hint: "Tab entra na prévia.",
  open: "Abrir", close: "Fechar prévia", previous: "Anterior", next: "Próximo",
  loading: "Carregando…", error: "Não foi possível carregar a prévia.", retry: "Tentar de novo",
  empty: "Nada para mostrar aqui.", denied: "Você não tem acesso a este item.",
};
