"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { encaixar, escritor, limitar, porTecla } from "../../pecas/degraus";
import { Numero } from "../../pecas/Numero";
import styles from "./ruler-slider.module.css";

export interface RulerSliderProps {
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
  /** De quantos em quantos passos vem um risco maior, com número. */
  majorEvery?: number;
  /** Distância entre dois riscos, em px. */
  spacing?: number;
  format?: (value: number) => string;
  unit?: string;
  name?: string;
  disabled?: boolean;
  className?: string;
}

/** Até onde desenhar os números, a partir da agulha: além disso, nem na tela mais larga aparecem. */
const ALCANCE = 1600;

export function RulerSlider({ label, value, defaultValue, onValueChange, onValueCommit, min = 0, max = 100, step = 1, largeStep, majorEvery = 10, spacing = 10, format = escritor(step), unit, name, disabled, className }: RulerSliderProps) {
  const id = useId(), degraus = { min, max, step }, [valor, mudar] = useValor(value, defaultValue ?? min, onValueChange);
  const gesto = useRef<{ id: number; x: number; de: number; ultimo: number; passos: [number, number][] } | null>(null);
  // Onde a fita está enquanto o dedo a leva, entre um passo e outro.
  const [solta, setSolta] = useState<number | null>(null);
  const px = (v: number) => (v - min) / step * spacing, por = (v: number) => { const g = gesto.current; if (g) { if (v === g.ultimo) return; g.ultimo = v; } else if (v === valor) return; mudar(v); };
  const desistir = () => { const g = gesto.current; gesto.current = null; setSolta(null); if (g && g.ultimo !== g.de) mudar(g.de); };
  useEsc(solta !== null, desistir);

  const grande = Math.max(1, Math.round(majorEvery)) * step, centro = solta ?? valor, alcance = ALCANCE / spacing * step, numeros: number[] = [];
  for (let i = Math.max(0, Math.ceil((centro - alcance - min) / grande)); min + i * grande <= Math.min(max, centro + alcance) + step / 1e6; i++) numeros.push(encaixar(min + i * grande, degraus));
  return (
    <div className={juntar(styles.raiz, className)}>
      <span id={id} className={styles.rotulo}>{label}</span>
      <div className={styles.valor} aria-hidden="true"><Numero texto={format(valor)} valor={valor} />{unit ? <small>{unit}</small> : null}</div>
      <div
        role="slider" tabIndex={disabled ? -1 : 0} className={styles.regua} data-pega={solta === null ? undefined : ""} aria-labelledby={id} aria-orientation="horizontal" aria-disabled={disabled || undefined}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={valor} aria-valuetext={unit ? `${format(valor)} ${unit}` : format(valor)}
        onKeyDown={event => {
          const novo = disabled || event.ctrlKey || event.metaKey || event.altKey ? undefined : porTecla(event.key, valor, degraus, largeStep);
          if (novo === undefined) return;
          event.preventDefault();
          if (novo !== valor) { por(novo); onValueCommit?.(novo); }
        }}
        onPointerDown={event => {
          if (disabled || event.button || !event.isPrimary || gesto.current) return;
          gesto.current = { id: event.pointerId, x: event.clientX, de: valor, ultimo: valor, passos: [] };
          event.currentTarget.setPointerCapture?.(event.pointerId);
          setSolta(valor);
        }}
        onPointerMove={event => {
          const g = gesto.current;
          if (g?.id !== event.pointerId) return;
          const livre = limitar(g.de - (event.clientX - g.x) / spacing * step, min, max);
          g.passos = [...g.passos.filter(([t]) => event.timeStamp - t < 80), [event.timeStamp, livre]];
          setSolta(livre);
          por(encaixar(livre, degraus));
        }}
        onPointerUp={event => {
          const g = gesto.current;
          if (g?.id !== event.pointerId) return;
          // Solta em movimento, a fita segue mais um pouco.
          const [t0, v0] = g.passos[0] ?? [0, g.ultimo], [t1, v1] = g.passos.at(-1) ?? [0, g.ultimo], parada = event.timeStamp - t1 > 50 || t1 - t0 < 8;
          const fim = encaixar(parada ? v1 : v1 + (v1 - v0) / (t1 - t0) * 140, degraus);
          por(fim);
          gesto.current = null;
          setSolta(null);
          onValueCommit?.(fim);
        }}
        onPointerCancel={event => { if (gesto.current?.id === event.pointerId) desistir(); }}
      >
        <div className={styles.janela}>
          <div className={styles.fita} style={{ "--_total": px(max), "--_x": px(centro), "--_vao": spacing, "--_meio": spacing * majorEvery / 2, "--_grande": spacing * majorEvery } as CSSProperties}>
            <span className={styles.riscos} />
            {numeros.map(v => <span key={v} className={styles.numero} style={{ "--_em": px(v) } as CSSProperties}>{format(v)}</span>)}
          </div>
        </div>
        <span className={styles.agulha} />
      </div>
      {name ? <input type="hidden" name={name} value={valor} disabled={disabled} /> : null}
    </div>
  );
}
export default RulerSlider;
