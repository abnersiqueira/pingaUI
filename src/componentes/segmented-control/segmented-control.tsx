"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { sobra, useSobra } from "../../ganchos/useSobra";
import { juntar } from "../../pecas/aparencia";
import { Marca } from "../../pecas/Marca";
import { andar } from "../../pecas/setas";
import { useLente } from "./lente";
import styles from "./segmented-control.module.css";

export interface Segment { value: string; label: string; accessory?: ReactNode }
export interface SegmentedControlProps {
  options: Segment[];
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
  /** O ponteiro ou o foco chegou a uma opção: hora de adiantar o que ela vai mostrar. */
  onOptionIntent?: (value: string) => void;
  fullWidth?: boolean;
  className?: string;
  /** `duration`, em segundos, muda quanto a marca leva para deslizar. */
  indicatorTransition?: { duration?: number; [opcao: string]: unknown };
}

export default function SegmentedControl({ options, value, onValueChange, label, onOptionIntent, fullWidth, className, indicatorTransition }: SegmentedControlProps) {
  const fila = useRef<HTMLDivElement>(null), lugar = useRef<DOMRect | null>(null), [direto, setDireto] = useState(false);
  // Pela etiqueta, a marca já está onde o dedo soltou: não precisa vir de longe.
  const escolher = (novo: string, naHora: boolean) => { setDireto(naHora); if (novo !== value) onValueChange(novo); };
  const { alvo, gestos, jaResolvido, lente } = useLente(options, escolher, onOptionIntent);
  const parada = options.some(o => o.value === value) ? value : options[0]?.value;
  useSobra(fila);
  useEffect(() => {
    const el = fila.current!, atual = el.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!atual || el.scrollWidth <= el.clientWidth + 1) return;
    const f = el.getBoundingClientRect(), a = atual.getBoundingClientRect(), folga = 24;
    if (a.left < f.left + folga) el.scrollLeft -= f.left + folga - a.left; else if (a.right > f.right - folga) el.scrollLeft += a.right - f.right + folga;
  }, [value]);
  return (
    <div className={juntar(styles.raiz, className)} role="group" aria-label={label} data-full-width={fullWidth || undefined} data-tag={lente ? alvo < 0 ? "closed" : "open" : undefined}>
      <div
        ref={fila} className={`${styles.fila} ${sobra}`} {...gestos}
        onKeyDown={event => { const novo = andar(event, event.currentTarget.querySelectorAll("button")); if (novo) escolher(novo.dataset.value!, false); }}
      >
        {options.map((opcao, i) => (
          <button
            key={opcao.value} type="button" className={styles.opcao} data-value={opcao.value} data-under={i === alvo || undefined} aria-pressed={opcao.value === value} tabIndex={opcao.value === parada ? 0 : -1}
            onClick={event => { if (!jaResolvido(event.detail)) escolher(opcao.value, false); }} onPointerEnter={() => onOptionIntent?.(opcao.value)} onFocus={() => onOptionIntent?.(opcao.value)}
          >
            {opcao.value === value ? <Marca lugar={lugar} className={styles.marca} duracao={direto ? 0 : indicatorTransition?.duration === undefined ? undefined : indicatorTransition.duration * 1000} /> : null}
            <span className={styles.rosto}>{opcao.label}{opcao.accessory}</span>
          </button>
        ))}
      </div>
      {lente}
    </div>
  );
}
