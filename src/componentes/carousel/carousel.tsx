"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Children, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { inerte } from "../../lib/inerte";
import { juntar } from "../../pecas/aparencia";
import { limitar } from "../../pecas/degraus";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import { Button } from "../button/Button";
import styles from "./carousel.module.css";

export interface CarouselProps {
  label: string;
  children: ReactNode;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Largura de cada slide em CSS. `cqw` mede o próprio carrossel. */
  slideSize?: string;
  slideLabel?: (index: number, count: number) => string;
  /** Milissegundos em cada slide. Mostra o botão que inicia e pausa a troca. */
  interval?: number;
  /** Já começa trocando, menos para quem pede menos movimento. */
  autoplay?: boolean;
  className?: string;
}

const defaultSlideLabel = (index: number, count: number) => `${index + 1} de ${count}`;
const poucoMovimento = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Carousel({ label, children, index: controlledIndex, defaultIndex = 0, onIndexChange, slideSize = "min(80cqw, 340px)", slideLabel = defaultSlideLabel, interval, autoplay = false, className }: CarouselProps) {
  const id = useId(), slides = Children.toArray(children), total = slides.length;
  const [valor, mudar] = useValor(controlledIndex, defaultIndex, onIndexChange), atual = limitar(Math.trunc(valor) || 0, 0, Math.max(0, total - 1));
  const raiz = useRef<HTMLElement>(null), trilho = useRef<HTMLDivElement>(null), abas = useRef<HTMLDivElement>(null), [tocando, setTocando] = useState(false), [dentro, setDentro] = useState(false);
  /** O slide para onde o carrossel anda sozinho. Até chegar, os do caminho não contam como escolha. */
  const destino = useRef<number>(undefined), arraste = useRef<{ x: number; rolagem: number; de: number; ultimo: number; quando: number; veloz: number; andou: boolean }>(undefined), primeiro = useRef(true);

  const lugarDe = (i: number) => { const t = trilho.current!, s = t.children[i] as HTMLElement; return s.offsetLeft + s.offsetWidth / 2 - t.clientWidth / 2; };
  const maisPerto = (x: number) => { let melhor = 0; for (let i = 1; i < total; i++) if (Math.abs(lugarDe(i) - x) < Math.abs(lugarDe(melhor) - x)) melhor = i; return melhor; };
  const rolar = (i: number, suave: boolean) => {
    if (!trilho.current?.children[i]) return;
    destino.current = Math.abs(lugarDe(i) - trilho.current.scrollLeft) > 1 ? i : undefined;
    trilho.current.scrollTo?.({ left: lugarDe(i), behavior: suave && !poucoMovimento() ? "smooth" : "instant" });
  };
  useIsoLayoutEffect(() => { rolar(atual, !primeiro.current); primeiro.current = false; }, [atual, total]);
  // Com outra largura, o mesmo slide continua no meio.
  const reencaixar = useEvento(() => { if (!arraste.current) rolar(atual, false); });
  useEffect(() => {
    if (typeof ResizeObserver === "undefined" || !trilho.current) return;
    const olho = new ResizeObserver(reencaixar);
    olho.observe(trilho.current);
    return () => olho.disconnect();
  }, [reencaixar]);

  const aoRolar = () => {
    const t = trilho.current!;
    if (destino.current !== undefined) { if (Math.abs(lugarDe(destino.current) - t.scrollLeft) <= 1) destino.current = undefined; return; }
    if (arraste.current) return;
    const perto = maisPerto(t.scrollLeft);
    if (perto !== atual) mudar(perto);
  };
  const ir = (i: number) => { if (i !== atual && i >= 0 && i < total) mudar(i); };

  useEffect(() => { if (autoplay && interval && !poucoMovimento()) setTocando(true); }, [autoplay, interval]);
  const passar = useEvento(() => { if (!document.hidden && !arraste.current) mudar((atual + 1) % total); });
  // Conta de novo a cada slide: escolher um dá a ele o tempo inteiro. Com alguém em cima ou com foco dentro, espera.
  const anda = tocando && !dentro && Boolean(interval) && total > 1;
  useEffect(() => { if (!anda) return; const relogio = setInterval(passar, interval); return () => clearInterval(relogio); }, [anda, interval, atual, passar]);

  const pegar = (event: PointerEvent<HTMLDivElement>) => {
    destino.current = undefined;
    // O dedo já rola o trilho sozinho.
    if (event.pointerType !== "mouse" || event.button) return;
    arraste.current = { x: event.clientX, rolagem: trilho.current!.scrollLeft, de: atual, ultimo: event.clientX, quando: event.timeStamp, veloz: 0, andou: false };
  };
  const arrastar = (event: PointerEvent<HTMLDivElement>) => {
    const a = arraste.current;
    if (!a) return;
    if (!a.andou) { if (Math.abs(event.clientX - a.x) < 5) return; a.andou = true; trilho.current!.setPointerCapture(event.pointerId); trilho.current!.dataset.pego = ""; }
    a.veloz = (event.clientX - a.ultimo) / Math.max(1, event.timeStamp - a.quando); a.ultimo = event.clientX; a.quando = event.timeStamp;
    trilho.current!.scrollLeft = a.rolagem - (event.clientX - a.x);
  };
  const soltar = () => {
    const a = arraste.current, t = trilho.current!;
    arraste.current = undefined;
    if (!a?.andou) return;
    delete t.dataset.pego;
    const perto = maisPerto(t.scrollLeft), para = perto === a.de && Math.abs(a.veloz) > 0.35 ? limitar(a.de - Math.sign(a.veloz), 0, total - 1) : perto;
    if (para === atual) rolar(atual, true); else ir(para);
    // O clique de quem só arrastou não abre o que está no slide.
    const engolir = (c: MouseEvent) => { c.preventDefault(); c.stopPropagation(); };
    t.addEventListener("click", engolir, { capture: true, once: true });
    setTimeout(() => t.removeEventListener("click", engolir, true));
  };
  const teclar = (event: KeyboardEvent) => {
    const para = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: total - 1 }[event.key];
    if (para === undefined) return;
    event.preventDefault();
    const i = (para + total) % total;
    ir(i);
    (abas.current!.children[i] as HTMLElement).focus();
  };
  return (
    <section
      ref={raiz} className={juntar(styles.raiz, className)} aria-roledescription="carrossel" aria-label={label} style={{ "--_slide": slideSize } as CSSProperties}
      onPointerEnter={event => { if (event.pointerType === "mouse") setDentro(true); }} onPointerLeave={() => setDentro(raiz.current!.contains(document.activeElement) && raiz.current!.querySelector(":focus-visible") !== null)}
      onFocus={event => { if (!(event.target as HTMLElement).closest("[data-tocar]") && event.target.matches(":focus-visible")) setDentro(true); }} onBlur={event => { if (!raiz.current!.contains(event.relatedTarget as Node | null)) setDentro(false); }}
    >
      <div ref={trilho} className={styles.trilho} tabIndex={-1} onScroll={aoRolar} onWheel={() => { destino.current = undefined; }} onPointerDown={pegar} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar} onDragStart={event => event.preventDefault()}>
        {slides.map((slide, i) => <div key={i} id={`${id}-${i}`} className={styles.slide} role="tabpanel" aria-roledescription="slide" aria-label={slideLabel(i, total)} data-atual={i === atual || undefined} inert={inerte(i !== atual)}>{slide}</div>)}
      </div>
      {total > 1 ? (
        <div className={styles.barra}>
          {interval ? <Button size="sm" variant="ghost" iconOnly data-tocar="" aria-label={tocando ? "Pausar a troca de slides" : "Iniciar a troca de slides"} onClick={() => { setTocando(!tocando); setDentro(false); }}>{tocando ? <Pause {...traco} size={16} /> : <Play {...traco} size={16} />}</Button> : null}
          <div ref={abas} className={styles.pontos} role="tablist" aria-label="Escolher um slide" onKeyDown={teclar}>
            {slides.map((_, i) => <button key={i} type="button" role="tab" className={styles.ponto} aria-selected={i === atual} aria-controls={`${id}-${i}`} aria-label={slideLabel(i, total)} tabIndex={i === atual ? 0 : -1} onClick={() => ir(i)} />)}
          </div>
          <span className={styles.setas}>
            <Button size="sm" variant="secondary" iconOnly aria-label="Slide anterior" aria-disabled={atual === 0 || undefined} onClick={() => ir(atual - 1)}><ChevronLeft {...traco} size={16} /></Button>
            <Button size="sm" variant="secondary" iconOnly aria-label="Próximo slide" aria-disabled={atual === total - 1 || undefined} onClick={() => ir(atual + 1)}><ChevronRight {...traco} size={16} /></Button>
          </span>
        </div>
      ) : null}
      {/* Trocando sozinho, não interrompe quem ouve. */}
      <span className={leitor.srOnly} aria-live="polite" aria-atomic="true">{anda ? "" : total ? slideLabel(atual, total) : ""}</span>
    </section>
  );
}

export default Carousel;
