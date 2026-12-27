import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { aoParar } from "../../pecas/ritmo";
import type { Segment } from "./segmented-control";
import styles from "./segmented-control.module.css";

/** Onde cada opção está, da esquerda para a direita. `i`: a ordem em `options`, que é outra quando se lê da direita. */
interface Lugar { i: number; meio: number; largura: number }
/** `de` e `x`: onde o dedo começou e onde está, contados de `esquerda`. `largura`: a da etiqueta, lida uma vez. */
interface Toque { id: number; de: number; x: number; lugares: Lugar[]; raiz: HTMLElement; caixa: DOMRect; esquerda: number; largura: number; timer: ReturnType<typeof setTimeout> }

/** `ALTURA`: a da etiqueta no CSS, com folga. `CANTO`: a etiqueta não cobre a curva do controle. */
const ESPERA = 80, SAIDA = 24, ALTURA = 48, CANTO = 12;

/** Embaixo, só quando em cima não cabe e embaixo há mais espaço. Conta o que corta: a tela e as áreas com rolagem. */
const ladoDe = ({ raiz, caixa }: Toque) => {
  let topo = 0, fim = innerHeight;
  for (let e = raiz.parentElement; e; e = e.parentElement) if (getComputedStyle(e).overflowY !== "visible") { const r = e.getBoundingClientRect(); topo = Math.max(topo, r.top); fim = Math.min(fim, r.bottom); }
  const acima = caixa.top - topo;
  return acima < ALTURA && acima < fim - caixa.bottom ? "bottom" : "top";
};

/**
 * No toque, o dedo cobre a opção que vai ser escolhida. Segurar mostra o nome dela em uma etiqueta acima do controle, que segue o dedo, e soltar escolhe.
 * A posição é escrita no próprio evento, sem passar pelo React. Com movimento reduzido, não aparece.
 */
export function useLente(options: Segment[], escolher: (value: string, comLente: boolean) => void, chegar?: (value: string) => void) {
  const no = useRef<HTMLSpanElement>(null), toque = useRef<Toque | null>(null), semClique = useRef(false);
  const [aberta, setAberta] = useState<{ i: number; lado: string; sai?: boolean } | null>(null);

  const embaixo = (t: Toque) => t.lugares.reduce((a, b) => Math.abs(b.meio - t.x) - b.largura / 2 < Math.abs(a.meio - t.x) - a.largura / 2 ? b : a);
  const pousar = (t: Toque) => {
    no.current!.style.translate = `${Math.max(CANTO, Math.min(t.caixa.width - CANTO - t.largura, t.x - t.largura / 2))}px 0`;
  };
  const largar = (soltou?: boolean) => {
    const t = toque.current;
    if (!t) return;
    clearTimeout(t.timer);
    toque.current = null;
    const lugar = embaixo(t), comLente = !!aberta && !aberta.sai;
    // Rápido demais para a etiqueta: um deslize de mais de meia opção também escolhe. Menos que isso é um clique.
    if (!comLente && !(soltou && Math.abs(t.x - t.de) > lugar.largura / 2)) return;
    // O navegador ainda manda o clique do item em que o toque começou.
    semClique.current = true;
    const opcao = soltou && options[lugar.i];
    if (opcao) escolher(opcao.value, comLente);
    if (comLente) setAberta({ ...aberta, sai: true });
  };

  useLayoutEffect(() => {
    if (aberta?.sai) return aoParar(no.current, () => setAberta(null));
    if (!aberta) return;
    // O dedo saiu entre o pedido e o desenho: vale o clique comum.
    const t = toque.current;
    if (!t) { setAberta(null); return; }
    t.largura ||= no.current!.offsetWidth;
    pousar(t);
  }, [aberta]);
  useEffect(() => () => clearTimeout(toque.current?.timer), []);

  return {
    /** A opção sob o dedo, enquanto ele decide. */
    alvo: aberta && !aberta.sai ? aberta.i : -1,
    /** Diz se o clique é o resto de um gesto que já escolheu ou desistiu. */
    jaResolvido: (detail: number) => { const veio = detail > 0 && semClique.current; semClique.current = false; return veio; },
    gestos: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        semClique.current = false;
        const fila = event.currentTarget, raiz = fila.parentElement!;
        // Sem espaço para todas, arrastar é rolar.
        if (matchMedia("(prefers-reduced-motion: reduce)").matches || event.pointerType !== "touch" || !event.isPrimary || !(event.target as Element).closest("button") || fila.scrollWidth > fila.clientWidth + 1) return;
        const caixa = raiz.getBoundingClientRect(), esquerda = caixa.left + raiz.clientLeft, x = event.clientX - esquerda;
        const lugares = [...fila.querySelectorAll("button")].map((b, i) => { const { left, width } = b.getBoundingClientRect(); return { i, meio: left + width / 2 - esquerda, largura: width }; });
        toque.current = {
          id: event.pointerId, de: x, x, lugares, raiz, caixa, esquerda, largura: 0,
          timer: setTimeout(() => { const t = toque.current; if (t) setAberta({ i: embaixo(t).i, lado: ladoDe(t) }); }, ESPERA),
        };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const t = toque.current;
        if (t?.id !== event.pointerId) return;
        const { left, right, top, bottom } = t.caixa, { clientX: x, clientY: y } = event;
        if (Math.max(left - x, x - right, top - y, y - bottom) > SAIDA) { largar(); return; }
        t.x = x - t.esquerda;
        if (!aberta || aberta.sai) return;
        pousar(t);
        const { i } = embaixo(t);
        if (i !== aberta.i && options[i]) { setAberta({ ...aberta, i }); chegar?.(options[i].value); }
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => { if (toque.current?.id === event.pointerId) largar(true); },
      onPointerCancel: () => largar(),
    },
    // Todas as opções ocupam o mesmo lugar: a etiqueta tem a largura da maior e não muda de tamanho no caminho.
    lente: aberta && (
      <span ref={no} className={styles.lens} data-state={aberta.sai ? "closed" : "open"} data-side={aberta.lado} aria-hidden="true">
        {options.map((option, i) => <span key={option.value} hidden={i !== aberta.i}>{option.label}</span>)}
      </span>
    ),
  };
}
