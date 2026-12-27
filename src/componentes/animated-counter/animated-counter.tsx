"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useNaTela } from "../../ganchos/useNaTela";
import { Numero } from "../../pecas/Numero";
import styles from "./animated-counter.module.css";

export interface AnimatedCounterProps {
  value: number;
  label?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Começa em zero e rola até o valor quando entra na tela. */
  animateOnView?: boolean;
  locale?: string;
  /** Só `duration`, em segundos. Sem ela, o ritmo do tema. */
  transition?: { duration?: number; [opcao: string]: unknown };
}

export function AnimatedCounter({ value, label, prefix = "", suffix = "", decimals = 0, animateOnView = false, locale = "pt-BR", transition }: AnimatedCounterProps) {
  const raiz = useRef<HTMLSpanElement>(null), [visto, setVisto] = useState(!animateOnView);
  useNaTela(raiz, naTela => { if (naTela) setVisto(true); }, !visto);
  const mostrado = visto ? value : 0;
  return (
    <span ref={raiz} className={styles.raiz} data-ritmo={transition?.duration === undefined ? undefined : ""} style={{ "--_duracao": transition?.duration === undefined ? undefined : `${transition.duration * 1000}ms` } as CSSProperties}>
      {label ? <span className={styles.nome}>{label}</span> : null}
      <Numero texto={prefix + mostrado.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix} valor={mostrado} />
    </span>
  );
}

export default AnimatedCounter;
