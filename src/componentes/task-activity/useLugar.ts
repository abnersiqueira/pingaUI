import type { RefObject } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";

/** Largura da coluna dos avisos. */
const AVISOS = 392;
/** Quanto cada peça à vista pede. Com mais de uma, vale a maior. */
const pedidos = new Map<object, number>();
function pedir(quem: object, px: number) {
  if (px) pedidos.set(quem, px); else pedidos.delete(quem);
  const { style } = document.documentElement;
  if (pedidos.size) style.setProperty("--g-bottom-activity", `${Math.max(...pedidos.values())}px`); else style.removeProperty("--g-bottom-activity");
}

/** Os avisos moram no mesmo canto. A peça diz na página, em `--g-bottom-activity`, quanto eles sobem além de `--g-bottom-bar`, que eles já conhecem. */
export function useLugar(raiz: RefObject<HTMLElement | null>, caixa: RefObject<HTMLElement | null>, position: "fixed" | "absolute", aberta: boolean) {
  useIsoLayoutEffect(() => {
    const no = caixa.current, base = raiz.current!, quem = {};
    if (!aberta || !no) return;
    let dito = 0;
    const medir = () => {
      const { right, top, bottom } = no.getBoundingClientRect(), estilo = getComputedStyle(base), lida = (v: string) => parseFloat(estilo.getPropertyValue(v)) || 0, barra = lida("--g-bottom-bar");
      // Presa à janela, vale onde ela vai parar: ela pode estar subindo agora.
      const altura = position === "fixed" ? lida("bottom") + no.offsetHeight + Math.max(barra, lida("--g-sticky-bottom"), lida("--g-toolbar-bottom")) : innerHeight - top;
      const encontra = right > innerWidth - AVISOS && innerHeight - bottom < innerHeight / 3 && top < innerHeight;
      // Os avisos já guardam 16 px do pé: ficam 8 entre eles e a peça.
      const px = encontra ? Math.max(0, Math.round(altura - barra - 8)) : 0;
      if (px !== dito) pedir(quem, dito = px);
    };
    medir();
    const olho = new ResizeObserver(medir), barras = new MutationObserver(medir), fim = new AbortController(), { signal } = fim;
    olho.observe(no);
    // As barras dizem a altura delas no style da página.
    barras.observe(document.documentElement, { attributeFilter: ["style"] });
    addEventListener("resize", medir, { signal });
    base.addEventListener("transitionend", medir, { signal });
    if (position === "absolute") addEventListener("scroll", medir, { capture: true, passive: true, signal });
    return () => { olho.disconnect(); barras.disconnect(); fim.abort(); pedir(quem, 0); };
  }, [aberta, position]);
}
