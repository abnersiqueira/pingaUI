import css from "./aVista.module.css";

// Só as partes baixadas sob demanda usam este arquivo. O que elas dividem com o resto da biblioteca, o empacotador embrulha para todos, e todos pagam.

export interface Area { left: number; top: number; right: number; bottom: number }

const px = (valor: string) => Number.parseFloat(valor) || 0;
/** Uma medida que as barras presas gravam no `style` da caixa. */
export const barra = (caixa: HTMLElement, nome: string) => px(caixa.style.getPropertyValue(nome));

/** As caixas que cortam o que está em `no`, de dentro para fora. A página não conta: com uma janela aberta, o body fica `hidden` sem cortar nada. */
export function quemCorta(no: Element | null | undefined) {
  const caixas: HTMLElement[] = [];
  let el = no as HTMLElement | null | undefined;
  while (el && getComputedStyle(el).position !== "fixed" && (el = el.parentElement) && el !== document.body) if (getComputedStyle(el).overflow !== "visible") caixas.push(el);
  return caixas;
}

/** O que sobra de `area` dentro da caixa, sem o que as barras presas dela cobrem. */
export function recortar(area: Area, caixa: HTMLElement): Area {
  const r = caixa.getBoundingClientRect();
  return {
    left: Math.max(area.left, r.left), top: Math.max(area.top, r.top + barra(caixa, "--g-sticky-top")),
    right: Math.min(area.right, r.right), bottom: Math.min(area.bottom, r.bottom - barra(caixa, "--g-sticky-bottom")),
  };
}

export const livre = css.livre!;
/** A tela sem as barras presas à página, sem o teclado do celular e sem a `folga` em volta. `no` tem a classe `livre`, que resolve as medidas delas. */
export function telaLivre(no: Element, folga = 0): Area {
  const { clientWidth, clientHeight } = document.documentElement, s = getComputedStyle(no), v = window.visualViewport;
  return {
    left: folga, top: px(s.scrollMarginTop) + folga, right: clientWidth - folga,
    // Zoom com os dedos também encolhe a área visível.
    bottom: Math.min(clientHeight - px(s.scrollMarginBottom), v && v.scale < 1.05 ? v.offsetTop + v.height : Infinity) - folga,
  };
}
