"use client";

import { Check } from "lucide-react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import styles from "./progress.module.css";

export interface ProgressProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  value?: number;
  max?: number;
  label?: string;
  /** Mostra a porcentagem ao lado do nome. */
  showValue?: boolean;
}

export function Progress({ value = 0, max = 100, label, showValue = false, className, ...props }: ProgressProps) {
  const parte = Math.min(1, Math.max(0, max > 0 ? value / max : 0)), pronto = parte === 1;
  // 99,6% ainda não é 100%.
  const porcento = pronto ? 100 : Math.min(99, Math.round(parte * 100));
  return (
    <div role="progressbar" aria-label={label ?? "Progresso"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcento} aria-valuetext={`${porcento}%`} {...props} className={juntar(styles.raiz, className)} data-done={pronto || undefined}>
      {label || showValue ? (
        <div className={styles.topo}>
          <span className={styles.nome}>{label}</span>
          {showValue ? <span className={styles.valor}>{pronto ? <Check size={14} {...traco} /> : null}<Numero texto={`${porcento}%`} valor={porcento} /></span> : null}
        </div>
      ) : null}
      <div className={styles.trilho}><span style={{ width: `${parte * 100}%` }} /></div>
    </div>
  );
}

export default Progress;
