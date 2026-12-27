/** O que o Peek lê da lista. Ela não sabe dele: só tem `data-row-id` em cada linha. */
const EDITA = "input:not([type=checkbox], [type=radio], [type=button]), select, textarea, [contenteditable]:not([contenteditable=false]), [role=textbox], [role=combobox]";
const ACIONA = "button, summary, input, [role=button], [role=checkbox], [role=switch], [role=radio], [role=tab], [role^=menuitem]";
const FOCAVEL = "a[href], button, input, select, textarea, summary, [tabindex]";

export const linhasDe = (area: Element) => [...area.querySelectorAll<HTMLElement>("[data-row-id]")];
export const linhaDe = (area: Element | null | undefined, id: string) => area?.querySelector<HTMLElement>(`[data-row-id=${JSON.stringify(id)}]`) ?? null;
export const linhaEm = (area: Element | null | undefined, alvo: EventTarget | null) => (alvo instanceof Element && area?.contains(alvo) ? alvo.closest<HTMLElement>("[data-row-id]") : null);
export const digita = (alvo: Element) => Boolean(alvo.closest(EDITA));

/** Quem está em foco já faz algo com esta tecla: o botão com o Espaço, o link com o Enter, a lista de seleção com o Espaço. */
export const temDono = (alvo: Element, tecla: string) =>
  digita(alvo) || (tecla === " " && Boolean(alvo.closest(`${ACIONA}, [aria-multiselectable=true]`))) || (tecla === "Enter" && Boolean(alvo.closest(`${ACIONA}, a[href]`)));

/** Quem recebe o foco na linha: ela mesma ou o primeiro controle dela. */
export const focavel = (linha: HTMLElement) => (linha.matches(FOCAVEL) ? linha : linha.querySelector<HTMLElement>(FOCAVEL));
export function focar(linha: HTMLElement) {
  const alvo = focavel(linha) ?? linha;
  if (alvo === linha && !linha.matches(FOCAVEL)) linha.tabIndex = -1;
  alvo.focus();
}

/** Uma lista longa só desenha o que está à vista: quem sabe a posição é o `aria-*` dela. Sem ele, vale a ordem na página. */
export function posicao(area: Element, linha: HTMLElement): [n: number, total: number | undefined] {
  const ler = (no: Element | null, nome: string) => Number(no?.getAttribute(nome)) || 0, sobra = (n: number) => (n > 0 ? n : undefined);
  if (ler(linha, "aria-posinset")) return [ler(linha, "aria-posinset"), sobra(ler(linha, "aria-setsize"))];
  const tabela = linha.closest("[aria-rowcount]");
  if (tabela && ler(linha, "aria-rowindex")) {
    const cabecalhos = tabela.querySelectorAll("[role=row]:not([data-row-id])").length;
    return [ler(linha, "aria-rowindex") - cabecalhos, sobra(ler(tabela, "aria-rowcount") - cabecalhos)];
  }
  const todas = linhasDe(area);
  return [todas.indexOf(linha) + 1, todas.length];
}

/** A parte da linha que se vê, em relação aos lados: numa tabela mais larga que a caixa, o fim da linha está escondido. */
export function visivel(linha: HTMLElement) {
  let caixa = linha.parentElement;
  while (caixa && caixa !== document.body && getComputedStyle(caixa).overflowX === "visible") caixa = caixa.parentElement;
  return {
    getBoundingClientRect() {
      const r = linha.getBoundingClientRect(), c = caixa?.getBoundingClientRect();
      if (!c?.width) return r;
      const x = Math.max(r.left, c.left);
      return new DOMRect(x, r.top, Math.max(0, Math.min(r.right, c.right) - x), r.height);
    },
  };
}

export type Lado = "right" | "left" | "bottom" | "top";
/** O lado com espaço. Em cima ou embaixo, continua onde está enquanto couber: a prévia não pula de um lado a outro a cada seta. */
export function ladoDe(r: DOMRect, largura: number, altura: number, antes?: Lado): Lado {
  const livre = { right: innerWidth - r.right, left: r.left, bottom: innerHeight - r.bottom, top: r.top };
  if (livre.right >= largura) return "right";
  if (livre.left >= largura) return "left";
  if ((antes === "bottom" || antes === "top") && livre[antes] >= altura) return antes;
  return livre.bottom >= altura || livre.bottom >= livre.top ? "bottom" : "top";
}
