"use client";

import { Numero } from "../../pecas/Numero";
import tom from "../../pecas/tom.module.css";
import styles from "./gauge.module.css";

type GaugeTone = "accent" | "success" | "warning" | "danger";
export interface GaugeThreshold {
  /** A partir deste valor, na mesma unidade de `value`. */
  from: number;
  tone: GaugeTone;
  label: string;
}
export interface GaugeProps {
  value: number;
  min?: number;
  max?: number;
  label: string;
  detail?: string;
  /** A cor sem faixas, ou antes da primeira. */
  tone?: GaugeTone;
  thresholds?: GaugeThreshold[];
}

// Três quartos de volta, com a abertura embaixo.
const arco = "M37.1 138.9 A72 72 0 1 1 138.9 138.9";

export function Gauge({ value, min = 0, max = 100, label, detail, tone = "accent", thresholds = [] }: GaugeProps) {
  const parte = Math.min(1, Math.max(0, max > min ? (value - min) / (max - min) : 0)), porcento = Math.round(parte * 100);
  const faixa = thresholds.filter(t => value >= t.from).sort((a, b) => b.from - a.from)[0], cor = faixa?.tone ?? tone;
  return (
    <figure className={`${tom.tom} ${styles.raiz}`} data-tone={cor}>
      <div role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={Math.min(max, Math.max(min, value))} aria-valuetext={[`${porcento}%`, faixa?.label, detail].filter(Boolean).join(", ")} className={styles.medidor}>
        <svg viewBox="0 0 176 158" aria-hidden="true">
          <path d={arco} className={styles.trilho} />
          <path d={arco} className={styles.valor} pathLength={100} style={{ strokeDasharray: `${parte * 100} 200` }} data-vazio={parte ? undefined : ""} />
        </svg>
        <div className={styles.centro} aria-hidden="true">
          <span className={styles.numero}><Numero texto={String(porcento)} valor={porcento} /><small>%</small></span>
          {faixa ? <span className={styles.faixa}>{faixa.label}</span> : null}
        </div>
      </div>
      <figcaption aria-hidden="true"><strong>{label}</strong>{detail ? <span>{detail}</span> : null}</figcaption>
    </figure>
  );
}

export default Gauge;
