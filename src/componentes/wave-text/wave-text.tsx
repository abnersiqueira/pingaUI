"use client";

import { forwardRef, useCallback, useImperativeHandle, useRef, type CSSProperties, type PointerEvent, type Ref } from "react";
import { useNaTela } from "../../ganchos/useNaTela";
import { juntar } from "../../pecas/aparencia";
import { calmo, letrasDe, visivel } from "../../pecas/letras";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./wave-text.module.css";

export type WaveTextVariant = "wave" | "bounce" | "scatter";
export interface WaveTextHandle {
  /** Começa na letra pedida e se espalha para os dois lados. */
  play: (from?: number) => void;
}
export interface WaveTextProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  variant?: WaveTextVariant;
  trigger?: "hover" | "in-view" | "both" | "manual";
  /** Altura do salto, em relação ao tamanho da letra. */
  amplitude?: number;
  /** Atraso entre uma letra e a vizinha, em segundos. */
  stagger?: number;
  /** Cor por onde a onda passa. */
  color?: string;
  ref?: Ref<WaveTextHandle>;
  className?: string;
  style?: CSSProperties;
}

/** Os quadros de uma letra. O espalhamento usa a posição, e não sorteio: a mesma palavra se mexe sempre igual. */
function quadros(variante: WaveTextVariant, altura: number, i: number, cor?: string): Keyframe[] {
  const pico = cor ? { color: cor } : {};
  if (variante === "bounce") return [{ translate: "0 0" }, { translate: `0 ${-altura}em`, offset: 0.35, ...pico }, { translate: "0 0", offset: 0.65 }, { translate: `0 ${-altura / 4}em`, offset: 0.82 }, { translate: "0 0" }];
  if (variante === "scatter") {
    const angulo = i * 2.4, x = Math.cos(angulo) * altura, y = Math.sin(angulo) * altura;
    return [{ translate: "0 0", rotate: "0deg" }, { translate: `${x.toFixed(3)}em ${y.toFixed(3)}em`, rotate: `${Math.round(Math.sin(angulo * 2) * 18)}deg`, offset: 0.4, ...pico }, { translate: "0 0", rotate: "0deg" }];
  }
  return [{ translate: "0 0" }, { translate: `0 ${-altura}em`, offset: 0.4, ...pico }, { translate: "0 0" }];
}

export const WaveText = forwardRef<WaveTextHandle, Omit<WaveTextProps, "ref">>(function WaveText(
  { text, as: Etiqueta = "span", variant = "wave", trigger = "both", amplitude = 0.4, stagger = 0.032, color, className, style }, ref,
) {
  const faixa = useRef<HTMLSpanElement>(null), emCurso = useRef<Animation[]>([]);
  const play = useCallback((from = 0) => {
    const letras = [...(faixa.current?.children ?? [])] as HTMLElement[];
    // No meio de uma onda, a nova esperaria as letras voltarem: deixa a primeira terminar.
    if (!letras[0]?.animate || calmo() || emCurso.current.some(a => a.playState === "running" || a.pending)) return;
    emCurso.current = letras.map((el, i) => el.animate(quadros(variant, amplitude, i, color), { duration: variant === "bounce" ? 700 : 520, delay: Math.abs(i - from) * stagger * 1000, easing: "ease-in-out" }));
  }, [variant, amplitude, stagger, color]);
  useImperativeHandle(ref, () => ({ play }), [play]);
  useNaTela(faixa, naTela => { if (naTela) play(); }, trigger === "in-view" || trigger === "both");

  const comMouse = trigger === "hover" || trigger === "both";
  const entrar = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType === "touch") return;
    const onde = [...faixa.current!.children].findIndex(l => { const c = l.getBoundingClientRect(); return e.clientX <= c.right; });
    play(Math.max(0, onde));
  };
  return (
    <Etiqueta className={juntar(styles.texto, className)} style={style}>
      <span className={leitor.srOnly}>{text}</span>
      <span ref={faixa} aria-hidden="true" className={styles.faixa} onPointerEnter={comMouse ? entrar : undefined}>
        {letrasDe(text).map((letra, i) => <span key={i}>{visivel(letra)}</span>)}
      </span>
    </Etiqueta>
  );
});
