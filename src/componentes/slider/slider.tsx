"use client";

import { Fragment, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { escritor } from "../../pecas/degraus";
import { Faixa } from "../../pecas/Faixa";
import { Numero } from "../../pecas/Numero";
import styles from "./slider.module.css";

export type SliderValue = number | [number, number];
export interface SliderMark { value: number; label?: string }
export interface SliderProps<T extends SliderValue = number> {
  label: string;
  value?: T;
  defaultValue?: T;
  /** A cada passo do arraste. */
  onValueChange?: (value: T) => void;
  /** Ao soltar ou a cada tecla. */
  onValueCommit?: (value: T) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Quanto PageUp e PageDown andam. O padrão são 10 passos. */
  largeStep?: number;
  marks?: (number | SliderMark)[];
  minStepsBetweenThumbs?: number;
  format?: (value: number) => string;
  showValue?: boolean;
  /** O nome de cada botão, quando são dois. */
  thumbLabels?: [string, string];
  start?: ReactNode;
  end?: ReactNode;
  name?: string;
  disabled?: boolean;
  /** Texto do botão que devolve o valor de antes. */
  restoreLabel?: (value: string) => string;
  className?: string;
}

const emLista = (v: SliderValue) => Array.isArray(v) ? v : [v];

export function Slider<T extends SliderValue = number>({ label, value, defaultValue, onValueChange, onValueCommit, min = 0, max = 100, step = 1, largeStep, marks = [], minStepsBetweenThumbs = 0, format = escritor(step), showValue = true, thumbLabels, start, end, name, disabled, restoreLabel = value => `Voltar a ${value}`, className }: SliderProps<T>) {
  const id = useId(), raiz = useRef<HTMLDivElement>(null);
  const [valor, mudar] = useValor<SliderValue>(value, defaultValue ?? min, onValueChange as ((v: SliderValue) => void) | undefined), valores = emLista(valor), dois = Array.isArray(valor);
  const [antes, setAntes] = useState<number[] | null>(null), mudou = antes && antes.some((v, i) => v !== valores[i]) ? antes : null;
  const juntos = (v: readonly number[]) => (dois ? [v[0], v[1]] : v[0]) as T, pontos = marks.map(m => typeof m === "number" ? { value: m } as SliderMark : m);
  const escrito = (v: readonly number[]) => v.map(format).join(" – ");
  return (
    <div
      ref={raiz} className={juntar(styles.raiz, className)} onFocus={event => { if (!event.currentTarget.contains(event.relatedTarget)) setAntes(a => a ?? valores); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setAntes(null); }}
    >
      <div className={styles.cabeca} data-cabeca="">
        <span id={id} className={styles.rotulo}>{label}</span>
        {showValue && mudou ? (
          <button
            type="button" className={styles.voltar} onMouseDown={event => event.preventDefault()}
            onClick={() => { mudar(juntos(mudou)); onValueCommit?.(juntos(mudou)); raiz.current!.querySelector<HTMLElement>("[role=slider]")!.focus({ preventScroll: true }); }}
          >{restoreLabel(escrito(mudou))}</button>
        ) : null}
        {showValue ? <span className={styles.valor} aria-hidden="true">{valores.map((v, i) => <Fragment key={i}>{i ? <i>–</i> : null}<Numero texto={format(v)} valor={v} /></Fragment>)}</span> : null}
      </div>
      <div className={styles.corpo}>
        {start ? <div className={styles.ponta}>{start}</div> : null}
        <Faixa
          className={styles.faixa} valores={valores} mudar={v => mudar(juntos(v))} firmar={v => onValueCommit?.(juntos(v))} rotulo={id} nomes={dois ? thumbLabels ?? [`${label}, mínimo`, `${label}, máximo`] : undefined}
          format={format} min={min} max={max} step={step} largeStep={largeStep} folga={minStepsBetweenThumbs * step} disabled={disabled} marcas={pontos.map(p => p.value)} tracos={mudou ?? undefined} balao
        />
        {end ? <div className={styles.ponta}>{end}</div> : null}
        {pontos.some(p => p.label) ? (
          <div className={styles.marcas} data-marca="" aria-hidden="true">
            {pontos.map(p => p.label ? <span key={p.value} style={{ "--_em": max > min ? (p.value - min) / (max - min) : 0 } as CSSProperties} data-on={valores.includes(p.value) || undefined}>{p.label}</span> : null)}
          </div>
        ) : null}
      </div>
      {name ? valores.map((v, i) => <input key={i} type="hidden" name={name} value={v} disabled={disabled} />) : null}
    </div>
  );
}
export default Slider;
