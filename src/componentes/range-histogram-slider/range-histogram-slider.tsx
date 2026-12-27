"use client";

import { useId, useMemo, type CSSProperties } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { escritor, limitar } from "../../pecas/degraus";
import { Faixa } from "../../pecas/Faixa";
import styles from "./range-histogram-slider.module.css";

export interface RangeHistogramSliderProps {
  label: string;
  /** Os valores soltos; a peça conta quantos caem em cada barra. */
  data: number[];
  value?: [number, number];
  defaultValue?: [number, number];
  /** A cada passo do arraste. */
  onValueChange?: (value: [number, number]) => void;
  /** Ao soltar ou a cada tecla. */
  onValueCommit?: (value: [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Quantas barras. */
  bins?: number;
  /** Ao soltar, o botão encosta na borda de uma barra. */
  snapToBins?: boolean;
  minStepsBetweenThumbs?: number;
  format?: (value: number) => string;
  /** O nome de cada botão. */
  thumbLabels?: [string, string];
  name?: string;
  disabled?: boolean;
  className?: string;
}

/** Quantos valores caem em cada uma das `bins` partes iguais entre `min` e `max`. O que está fora não conta. */
export function histogram(data: number[], min: number, max: number, bins: number): number[] {
  const contas = Array.from({ length: bins }, () => 0), largura = (max - min) / bins;
  for (const v of data) if (v >= min && v <= max) contas[largura > 0 ? Math.min(bins - 1, Math.floor((v - min) / largura)) : 0]!++;
  return contas;
}

export function RangeHistogramSlider({ label, data, value, defaultValue, onValueChange, onValueCommit, min: minProp, max: maxProp, step = 1, bins = 32, snapToBins = true, minStepsBetweenThumbs = 1, format = escritor(step), thumbLabels = [`${label}, mínimo`, `${label}, máximo`], name, disabled, className }: RangeHistogramSliderProps) {
  const id = useId();
  const { min, max, contas, maior } = useMemo(() => {
    // Por laço: espalhar uma lista muito longa em Math.max estoura a pilha.
    let menor = 0, topo = data.length ? -Infinity : 0;
    for (const v of data) { menor = Math.min(menor, v); topo = Math.max(topo, v); }
    const min = minProp ?? Math.floor(menor / step) * step, max = Math.max(min, maxProp ?? Math.ceil(topo / step) * step), contas = histogram(data, min, max, bins);
    return { min, max, contas, maior: Math.max(1, ...contas) };
  }, [data, minProp, maxProp, step, bins]);
  const [valor, mudar] = useValor(value, defaultValue ?? ([min, max] as [number, number]), onValueChange), [de, ate] = valor;
  const barra = (max - min) / bins || step, parte = (v: number, i: number) => `${limitar((v - min) / barra - i, 0, 1) * 100}%`;
  return (
    <div className={juntar(styles.raiz, className)}>
      <div className={styles.cabeca}><span id={id}>{label}</span><span className={styles.valor} aria-hidden="true">{format(de)}<i>–</i>{format(ate)}</span></div>
      <Faixa
        className={styles.faixa} valores={valor} mudar={v => mudar(v as [number, number])} firmar={v => onValueCommit?.(v as [number, number])} rotulo={id} nomes={thumbLabels} disabled={disabled} folga={minStepsBetweenThumbs * step}
        largeStep={Math.max(step, barra)} aoSoltar={snapToBins ? v => min + Math.round((v - min) / barra) * barra : undefined} {...{ min, max, step, format }}
      >
        <div className={styles.barras} aria-hidden="true">
          {contas.map((n, i) => <span key={i} className={styles.barra} style={{ "--_parte": n / maior, "--_a": parte(de, i), "--_b": parte(ate, i) } as CSSProperties} />)}
        </div>
      </Faixa>
      {name ? valor.map((v, i) => <input key={i} type="hidden" name={name} value={v} disabled={disabled} />) : null}
    </div>
  );
}
export default RangeHistogramSlider;
