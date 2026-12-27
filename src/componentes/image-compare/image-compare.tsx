"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { limitar } from "../../pecas/degraus";
import { traco } from "../../pecas/icone";
import styles from "./image-compare.module.css";

export interface ImageCompareProps {
  before: ReactNode;
  after: ReactNode;
  /** Onde fica a divisória, de 0 a 100. O antes vai do começo até ela. */
  position?: number;
  defaultPosition?: number;
  onPositionChange?: (position: number) => void;
  orientation?: "horizontal" | "vertical";
  labels?: [string, string] | false;
  label?: string;
  aspectRatio?: string;
  className?: string;
}

export function ImageCompare({ before, after, position, defaultPosition = 50, onPositionChange, orientation = "horizontal", labels = ["Antes", "Depois"], label = "Antes e depois", aspectRatio = "3 / 2", className }: ImageCompareProps) {
  const raiz = useRef<HTMLDivElement>(null), alca = useRef<HTMLDivElement>(null), folga = useRef(0), [valor, mudar] = useValor(position, defaultPosition, onPositionChange);
  const onde = limitar(Number.isFinite(valor) ? valor : 50, 0, 100), emPe = orientation === "vertical", depois = Math.round(100 - onde);
  const ir = (para: number) => { const novo = limitar(para, 0, 100); if (novo !== onde) mudar(novo); };
  const lugar = (event: PointerEvent) => {
    const r = raiz.current!.getBoundingClientRect(), tamanho = emPe ? r.height : r.width;
    return tamanho ? (100 * (emPe ? event.clientY - r.top : event.clientX - r.left)) / tamanho : onde;
  };
  const pegar = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || !event.isPrimary) return;
    const naAlca = alca.current!.contains(event.target as Node);
    // Fora da alça, o dedo pode querer rolar a página: só o toque sem arraste leva a divisória até ele.
    if (event.pointerType === "touch" && !naAlca) return;
    event.preventDefault();
    alca.current!.focus({ preventScroll: true });
    raiz.current!.setPointerCapture?.(event.pointerId);
    folga.current = naAlca ? onde - lugar(event) : 0;
    raiz.current!.dataset.pega = "";
    if (!naAlca) ir(lugar(event));
  };
  const largar = () => { delete raiz.current!.dataset.pega; };
  const teclar = (event: KeyboardEvent) => {
    const passo = event.shiftKey ? 10 : 1;
    // As setas levam a divisória para o lado delas. As outras contam o quanto se vê do depois, que é o valor lido em voz alta.
    const para = { ArrowRight: onde + passo, ArrowDown: onde + passo, ArrowLeft: onde - passo, ArrowUp: onde - passo, PageUp: onde - 10, PageDown: onde + 10, Home: 100, End: 0 }[event.key];
    if (para === undefined) return;
    event.preventDefault();
    ir(para);
  };
  return (
    <div
      ref={raiz} className={juntar(styles.raiz, className)} data-orientation={orientation} style={{ aspectRatio, "--_onde": `${onde}%` } as CSSProperties}
      onPointerDown={pegar} onPointerMove={event => { if (raiz.current!.dataset.pega !== undefined) ir(lugar(event) + folga.current); }} onPointerUp={largar} onPointerCancel={largar} onLostPointerCapture={largar} onDragStart={event => event.preventDefault()}
      onClick={event => { if ((event.nativeEvent as globalThis.PointerEvent).pointerType === "touch" && !alca.current!.contains(event.target as Node)) ir(lugar(event as unknown as PointerEvent)); }}
    >
      <div className={styles.imagem}>{after}</div>
      <div className={styles.imagem} data-antes="">{before}</div>
      {labels ? <><span className={styles.rotulo} data-lado="antes" data-some={onde < 12 || undefined}>{labels[0]}</span><span className={styles.rotulo} data-lado="depois" data-some={onde > 88 || undefined}>{labels[1]}</span></> : null}
      <div className={styles.divisoria}>
        <div ref={alca} className={styles.alca} role="slider" tabIndex={0} aria-label={label} aria-orientation={orientation} aria-valuemin={0} aria-valuemax={100} aria-valuenow={depois} aria-valuetext={`${depois}% do depois`} onKeyDown={teclar}>
          <ChevronLeft {...traco} size={14} /><ChevronRight {...traco} size={14} />
        </div>
      </div>
    </div>
  );
}

export default ImageCompare;
