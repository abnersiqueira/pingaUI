"use client";

import { forwardRef, useEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode, type Ref, type UIEvent } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { juntarRefs } from "../../pecas/juntarRefs";
import styles from "./scroll-area.module.css";

/** Para que lados ainda há conteúdo escondido. */
export interface ScrollAreaEdges { top: boolean; bottom: boolean; left: boolean; right: boolean }
export interface ScrollAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, "onScroll"> {
  children?: ReactNode;
  orientation?: "vertical" | "horizontal" | "both";
  /** Quantos px a borda leva para sumir. 0 desliga. */
  fade?: number;
  scrollbars?: "auto" | "always";
  /** Quanto a barra espera, parada, antes de sumir, em ms. */
  hideDelay?: number;
  maxHeight?: CSSProperties["maxHeight"];
  snap?: CSSProperties["scrollSnapType"];
  /** Nome da região, para o leitor de tela. */
  label?: string;
  /** Em rolagem só para os lados, a roda do mouse também rola. */
  wheelToHorizontal?: boolean;
  viewportClassName?: string;
  viewportStyle?: CSSProperties;
  viewportRef?: Ref<HTMLDivElement>;
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  onEdgeChange?: (edges: ScrollAreaEdges) => void;
}

const eixos = { x: { tela: "clientWidth", tudo: "scrollWidth", onde: "scrollLeft", ponto: "clientX" }, y: { tela: "clientHeight", tudo: "scrollHeight", onde: "scrollTop", ponto: "clientY" } } as const;
type Eixo = keyof typeof eixos;

export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea({ children, orientation = "vertical", fade = 28, scrollbars = "auto", hideDelay = 900, maxHeight, snap, label, wheelToHorizontal = true, viewportClassName, viewportStyle, viewportRef, onScroll, onEdgeChange, className, ...props }, ref) {
  const raiz = useRef<HTMLDivElement>(null), tela = useRef<HTMLDivElement>(null), some = useRef<ReturnType<typeof setTimeout>>(undefined), antes = useRef<string>(undefined), [sobra, setSobra] = useState(false);
  const minhas: Eixo[] = orientation === "both" ? ["y", "x"] : orientation === "horizontal" ? ["x"] : ["y"];
  const refRaiz = useMemo(() => juntarRefs(raiz, ref), [ref]), refTela = useMemo(() => juntarRefs(tela, viewportRef), [viewportRef]);

  // Direto no DOM: rolar não renderiza nada.
  const medir = useEvento(() => {
    const el = tela.current;
    if (!el) return;
    const lado = { top: false, bottom: false, left: false, right: false }, rtl = getComputedStyle(el).direction === "rtl";
    for (const eixo of minhas) {
      const { tela: t, tudo, onde } = eixos[eixo], resto = el[tudo] - el[t], foi = Math.abs(el[onde]), barra = raiz.current!.querySelector<HTMLElement>(`[data-axis="${eixo}"]`)!, passa = resto > 1;
      barra.toggleAttribute("data-hidden", !passa);
      const comeco = passa && foi > 1, fim = passa && foi < resto - 1;
      if (eixo === "y") { lado.top = comeco; lado.bottom = fim; } else { lado.left = rtl ? fim : comeco; lado.right = rtl ? comeco : fim; }
      if (!passa) continue;
      const trilho = eixo === "x" ? barra.clientWidth : barra.clientHeight, dedo = Math.max(24, (trilho * el[t]) / el[tudo]);
      barra.style.setProperty("--_dedo", `${dedo}px`);
      barra.style.setProperty("--_onde", `${((el[onde] / resto) * (trilho - dedo)).toFixed(2)}px`);
    }
    el.dataset.sobra = Object.entries(lado).filter(([, ha]) => ha).map(([nome]) => nome).join(" ");
    setSobra(Object.values(lado).some(Boolean));
    if (antes.current !== el.dataset.sobra) { antes.current = el.dataset.sobra; onEdgeChange?.(lado); }
  });
  useIsoLayoutEffect(() => {
    const el = tela.current!;
    medir();
    if (typeof ResizeObserver === "undefined") return;
    // O conteúdo cresce sem a caixa mudar de tamanho: observa também os filhos, e os que chegam depois.
    const olho = new ResizeObserver(medir), seguir = () => { olho.disconnect(); olho.observe(el); for (const filho of el.children) olho.observe(filho); }, filhos = new MutationObserver(() => { seguir(); medir(); });
    seguir();
    filhos.observe(el, { childList: true });
    return () => { olho.disconnect(); filhos.disconnect(); };
  }, [medir, orientation]);
  useEffect(() => () => clearTimeout(some.current), []);
  const mostrar = () => { raiz.current!.dataset.ativa = ""; clearTimeout(some.current); some.current = setTimeout(() => { delete raiz.current?.dataset.ativa; }, hideDelay); };

  // O onWheel do React não deixa segurar a rolagem da página.
  useEffect(() => {
    const el = tela.current!;
    if (orientation !== "horizontal" || !wheelToHorizontal) return;
    const rodar = (e: WheelEvent) => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const de = el.scrollLeft;
      el.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (getComputedStyle(el).direction === "rtl" ? -1 : 1);
      // No fim do caminho, a roda volta a ser da página.
      if (el.scrollLeft !== de) e.preventDefault();
    };
    el.addEventListener("wheel", rodar, { passive: false });
    return () => el.removeEventListener("wheel", rodar);
  }, [orientation, wheelToHorizontal]);

  const pegar = (e: PointerEvent<HTMLDivElement>, eixo: Eixo) => {
    if (e.button) return;
    e.preventDefault();
    const el = tela.current!, barra = e.currentTarget, { tela: t, tudo, onde, ponto } = eixos[eixo], polegar = barra.firstElementChild!, caixa = polegar.getBoundingClientRect(), [comeco, tamanho] = eixo === "x" ? [caixa.left, caixa.width] : [caixa.top, caixa.height];
    const trilho = (eixo === "x" ? barra.clientWidth : barra.clientHeight) - tamanho, porPx = (el[tudo] - el[t]) / Math.max(1, trilho);
    // Fora do polegar, ele vem para baixo do ponteiro.
    if (e[ponto] < comeco || e[ponto] > comeco + tamanho) el[onde] += (e[ponto] - comeco - tamanho / 2) * porPx;
    const de = e[ponto], partiu = el[onde];
    barra.setPointerCapture(e.pointerId);
    barra.dataset.pega = "";
    const mover = (m: globalThis.PointerEvent) => { el[onde] = partiu + (m[ponto] - de) * porPx; }, soltar = () => { delete barra.dataset.pega; barra.removeEventListener("pointermove", mover); };
    barra.addEventListener("pointermove", mover);
    barra.addEventListener("lostpointercapture", soltar, { once: true });
  };
  return (
    <div {...props} ref={refRaiz} className={juntar(styles.raiz, className)} data-orientation={orientation} data-scrollbars={scrollbars}>
      <div ref={refTela} className={juntar(styles.tela, viewportClassName)} style={{ maxHeight, scrollSnapType: snap, ...viewportStyle, "--_fade": `${fade}px` } as CSSProperties} tabIndex={sobra ? 0 : undefined} role={label ? "region" : undefined} aria-label={label} onScroll={e => { medir(); mostrar(); onScroll?.(e); }}>{children}</div>
      {minhas.map(eixo => <div key={eixo} data-axis={eixo} data-hidden="" className={styles.barra} aria-hidden="true" onPointerDown={e => pegar(e, eixo)}><span /></div>)}
    </div>
  );
});

export default ScrollArea;
