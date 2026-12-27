/* A barra guarda peças de fora (ToggleGroup, DropdownMenu, campos), que não a conhecem. Por isso a fila do Tab e o que cabe são lidos do HTML, e não do React. */

const FOCAVEIS = "button, a[href], input:not([type=hidden]), select, textarea, [contenteditable=true], [role][tabindex]";
/** O que não vira linha de menu: o grupo com um destes não vai para "Mais". */
const FIXOS = "input, select, textarea, [contenteditable=true], [aria-haspopup]";
/** Usam todas as setas. */
const PRESOS = "select, [contenteditable=true], [role=slider], [role=spinbutton]";

export const itens = (face: Element | undefined) => [...face?.querySelectorAll<HTMLElement>(FOCAVEIS) ?? []]
  .filter(el => !el.matches(":disabled, [aria-hidden=true]") && !el.closest("[data-fora]") && el.checkVisibility?.() !== false);

const deTexto = (el: HTMLElement): el is HTMLInputElement => el.matches("textarea, input:not([type=checkbox], [type=button], [type=submit])");
/** Número, data e e-mail não dizem onde está o cursor. */
const prende = (el: HTMLElement) => el.matches(PRESOS) || (deTexto(el) && el.selectionStart === null);
/** O campo precisa desta seta? Em texto, até o cursor chegar à ponta. */
const precisa = (el: HTMLElement, avanca: boolean, vertical: boolean) => prende(el) || (deTexto(el) && (vertical
  ? el.matches("textarea, [role=combobox]")
  : el.selectionStart !== el.selectionEnd || el.selectionStart !== (avanca ? el.value.length : 0)));

const ultimos = new WeakMap<Element, HTMLElement>();
/** Uma parada de Tab só: o último em que o foco esteve. Quem está em um campo que usa todas as setas sai dele pelo Tab, para o vizinho. */
export function fila(face: Element | undefined, focado?: HTMLElement) {
  if (!face) return;
  const lista = itens(face);
  if (focado && lista.includes(focado)) ultimos.set(face, focado);
  const i = Math.max(0, lista.indexOf(ultimos.get(face)!)), parada = lista[i];
  const vizinhos = parada && parada === document.activeElement && prende(parada);
  lista.forEach((el, j) => {
    const quer = i === j || (vizinhos && Math.abs(i - j) === 1) ? 0 : -1;
    if (el.tabIndex !== quer) el.tabIndex = quer;
  });
}

/** Para onde a tecla leva, ou nada, quando ela é do controle em foco. */
export function vizinho(face: Element | undefined, el: HTMLElement, tecla: string, vertical: boolean) {
  const lista = itens(face), i = lista.indexOf(el);
  if (i < 0) return;
  if (tecla === "Home" || tecla === "End") return prende(el) || deTexto(el) ? undefined : lista.at(tecla === "Home" ? 0 : -1);
  const setas = vertical ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
  if (!vertical && getComputedStyle(el).direction === "rtl") setas.reverse();
  const passo = setas.indexOf(tecla);
  if (passo < 0 || precisa(el, passo === 1, vertical)) return;
  return lista[(i + (passo ? 1 : -1) + lista.length) % lista.length];
}

/** Tira da barra, do menos importante ao mais, os grupos que não cabem. Quem sai continua desenhado, invisível: a medida não depende do que está à vista, e por isso não há laço. */
export function caber(face: HTMLElement, regua: HTMLElement, vertical: boolean) {
  const lado = vertical ? "height" : "width", tamanho = (el: Element) => el.getBoundingClientRect()[lado], estilo = getComputedStyle(face);
  const folga = (el: Element, pontas = vertical ? ["paddingTop", "paddingBottom"] as const : ["paddingLeft", "paddingRight"] as const) => pontas.reduce((soma, p) => soma + (parseFloat(getComputedStyle(el)[p]) || 0), 0);
  const vao = parseFloat(estilo.columnGap) || 0, cabe = tamanho(regua) - folga(regua.parentElement!) - folga(face) + 0.1;
  const filhos = [...face.children] as HTMLElement[], mais = filhos.pop()!, sai = new Set<Element>();
  const candidatos = filhos.filter(f => f.dataset.prioridade && !f.querySelector(FIXOS)).reverse().sort((a, b) => Number(a.dataset.prioridade) - Number(b.dataset.prioridade));
  let ficam: HTMLElement[];
  for (;;) {
    let separador: HTMLElement | undefined;
    ficam = [];
    for (const f of filhos) {
      if (sai.has(f)) continue;
      // Separador só entre dois que ficaram.
      if (f.getAttribute("role") === "separator") { if (ficam.length) separador = f; continue; }
      if (separador) ficam.push(separador);
      separador = undefined;
      ficam.push(f);
    }
    if (sai.size) ficam.push(mais);
    if (!candidatos.length || ficam.reduce((soma, f) => soma + tamanho(f) + vao, -vao) <= cabe) break;
    sai.add(candidatos.shift()!);
  }
  const perdeuFoco = [...sai].some(f => f.contains(document.activeElement));
  for (const f of [...filhos, mais]) {
    const fora = !ficam.includes(f);
    f.toggleAttribute("data-fora", fora);
    f.style.visibility = fora ? "hidden" : "";
  }
  if (perdeuFoco) mais.focus({ preventScroll: true });
}
