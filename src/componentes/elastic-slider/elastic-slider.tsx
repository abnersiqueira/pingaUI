"use client";

import { useId, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { escritor } from "../../pecas/degraus";
import { Faixa } from "../../pecas/Faixa";
import styles from "./elastic-slider.module.css";

export interface ElasticSliderMark { value: number; label?: string }
export interface ElasticSliderProps {
  label: string;
  value?: number;
  defaultValue?: number;
  /** A cada passo do arraste. */
  onValueChange?: (value: number) => void;
  /** Ao soltar ou a cada tecla. */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Quanto PageUp e PageDown andam. O padrão são 10 passos. */
  largeStep?: number;
  marks?: (number | ElasticSliderMark)[];
  format?: (value: number) => string;
  showValue?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  name?: string;
  disabled?: boolean;
  className?: string;
}

export function ElasticSlider({ label, value, defaultValue, onValueChange, onValueCommit, min = 0, max = 100, step = 1, largeStep, marks = [], format = escritor(step), showValue = true, startIcon, endIcon, name, disabled, className }: ElasticSliderProps) {
  const id = useId(), [valor, mudar] = useValor(value, defaultValue ?? min, onValueChange), pontos = marks.map(m => typeof m === "number" ? { value: m } as ElasticSliderMark : m);
  return (
    <div className={juntar(styles.raiz, className)}>
      <div className={styles.cabeca}><span id={id}>{label}</span>{showValue ? <span className={styles.valor} aria-hidden="true">{format(valor)}</span> : null}</div>
      <div className={styles.corpo}>
        {startIcon ? <span className={styles.ponta} aria-hidden="true">{startIcon}</span> : null}
        <Faixa
          className={styles.faixa} elastica balao valores={[valor]} mudar={([v]) => mudar(v!)} firmar={([v]) => onValueCommit?.(v!)} rotulo={id} marcas={pontos.map(p => p.value)} disabled={disabled}
          format={v => { const texto = format(v), nome = pontos.find(p => p.value === v)?.label; return nome ? `${texto}, ${nome}` : texto; }} {...{ min, max, step, largeStep }}
        />
        {endIcon ? <span className={styles.ponta} aria-hidden="true">{endIcon}</span> : null}
      </div>
      {name ? <input type="hidden" name={name} value={valor} disabled={disabled} /> : null}
    </div>
  );
}
export default ElasticSlider;
