import type { RefObject } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";

/** Quanto cada barra aberta pede em cada lugar. Com mais de uma, vale a maior; sem nenhuma, volta o que havia. */
const pedidos = new WeakMap<Element, Map<string, { antes: string; barras: Map<object, number> }>>();
function publicar(no: HTMLElement, nome: string, quem: object, px: number) {
  const doNo = pedidos.get(no) ?? new Map(), pedido = doNo.get(nome) ?? { antes: no.style.getPropertyValue(nome), barras: new Map<object, number>() };
  pedidos.set(no, doNo.set(nome, pedido));
  if (px) pedido.barras.set(quem, px); else pedido.barras.delete(quem);
  if (pedido.barras.size) { no.style.setProperty(nome, `${Math.max(...pedido.barras.values())}px`); return; }
  no.style.setProperty(nome, pedido.antes);
  doNo.delete(nome);
}
const quemRola = (de: HTMLElement) => {
  for (let no = de.parentElement; no && no !== document.body; no = no.parentElement) if (/auto|scroll/.test(getComputedStyle(no).overflowY)) return no;
  return document.documentElement;
};
/** Distância entre a barra e a última linha. */
const FOLGA = 8;

/**
 * Nada fica embaixo da barra. Ela não conhece ninguém, só publica a altura medida:
 * `--g-list-end` na caixa da lista, `--g-bottom-bar` na página, para os avisos, e `scroll-padding` em quem rola.
 */
export function usePe(trilho: RefObject<HTMLElement | null>, barra: RefObject<HTMLElement | null>, caixa: RefObject<HTMLElement | null> | undefined, aberta: boolean, peloTeclado: RefObject<boolean>) {
  useIsoLayoutEffect(() => {
    const no = barra.current, base = trilho.current;
    if (!aberta || !no || !base) return;
    // Se a barra já nasce aberta com a página, o ref da caixa só é preso depois deste efeito: por isso ele é lido a cada medida.
    let lista = caixa?.current;
    const reserva = base.parentElement!.querySelector<HTMLElement>(":scope > [data-reserva]"), rola = quemRola(base), janela = document.documentElement, quem = {};
    const publicarTudo = (espaco: number, daJanela: number) => {
      if (lista) publicar(lista, "--g-list-end", quem, espaco);
      publicar(rola, "scroll-padding-bottom", quem, espaco);
      publicar(janela, "--g-bottom-bar", quem, daJanela);
    };
    const medir = () => {
      lista ??= caixa?.current;
      const altura = no.offsetHeight + (parseFloat(getComputedStyle(no).marginBottom) || 0), espaco = altura + FOLGA;
      if (reserva) reserva.style.height = `${espaco}px`;
      // Os avisos só sobem quando a barra está no terço de baixo da janela. Mais acima, ela não os encontra.
      const fim = innerHeight - base.getBoundingClientRect().bottom;
      publicarTudo(espaco, fim + altura > 0 && fim + altura < innerHeight / 3 ? Math.round(fim + altura) : 0);
    };
    medir();
    // A barra nasceu em cima da linha em que se está pelo teclado: a linha sobe. Com o ponteiro, nada anda embaixo dele.
    const foco = document.activeElement;
    if (foco && peloTeclado.current && (lista ?? base.parentElement)?.contains(foco) && !base.contains(foco)) (foco.closest("[data-row-id]") ?? foco).scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const olho = new ResizeObserver(medir);
    olho.observe(no);
    const fim = new AbortController();
    addEventListener("scroll", medir, { capture: true, passive: true, signal: fim.signal });
    addEventListener("resize", medir, { signal: fim.signal });
    return () => {
      olho.disconnect();
      fim.abort();
      publicarTudo(0, 0);
    };
  }, [aberta]);
}
