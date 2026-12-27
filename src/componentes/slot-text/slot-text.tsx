"use client";

import { useRef, type CSSProperties } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { calmo, letrasDe, visivel } from "../../pecas/letras";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./slot-text.module.css";

export interface SlotTextProps {
  value: string | number;
  /** Só para número. Sem ele, o formato é o do português. */
  format?: (value: number) => string;
  /** Tempo de cada rolo, em segundos. */
  duration?: number;
  /** Atraso entre um rolo e o próximo, em segundos. */
  stagger?: number;
  /** Voltas inteiras antes de parar. */
  spins?: number;
  /** De que lado as letras de antes e de agora se comparam. Número, pelo fim. */
  align?: "start" | "end";
  /** Lê o valor novo no leitor de tela. */
  announce?: boolean;
  className?: string;
  style?: CSSProperties;
}

const algarismos = [..."0123456789"], alfabeto = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const numero = new Intl.NumberFormat("pt-BR");
/** O que passa pela janela entre uma letra e outra. Pontuação não gira: só troca. */
function percurso(de: string, ate: string, voltas: number) {
  const roda = algarismos.includes(ate) ? algarismos : alfabeto.includes(ate.toUpperCase()) ? (ate === ate.toUpperCase() ? alfabeto : alfabeto.map(l => l.toLowerCase())) : undefined;
  if (!roda) return [de, ate];
  const inicio = Math.max(0, roda.indexOf(de)), passos = ((roda.indexOf(ate) - inicio + roda.length) % roda.length) + voltas * roda.length;
  // Mais de 24 letras num rolo passam rápido demais para se ver: fica o começo e o fim.
  const casas = Array.from({ length: passos + 1 }, (_, i) => roda[(inicio + i) % roda.length]!);
  casas[0] = de;
  return casas.length > 24 ? [...casas.slice(0, 12), ...casas.slice(-12)] : casas;
}

export function SlotText({ value, format, duration = 0.9, stagger = 0.07, spins = 1, align = typeof value === "number" ? "end" : "start", announce = false, className, style }: SlotTextProps) {
  const texto = typeof value === "number" ? (format ?? numero.format)(value) : value, letras = letrasDe(texto);
  const caixa = useRef<HTMLSpanElement>(null), antes = useRef(texto);

  useIsoLayoutEffect(() => {
    const velho = letrasDe(antes.current), el = caixa.current!;
    antes.current = texto;
    if (velho.join("") === texto || !el.animate || calmo()) return;
    const janelas = [...el.children] as HTMLElement[], sobra = align === "end" ? velho.length - janelas.length : 0;
    const feitas = janelas.flatMap((janela, i) => {
      const de = velho[i + sobra] ?? "", ate = letras[i]!;
      if (de === ate) return [];
      const casas = percurso(de, ate, spins), rolo = document.createElement("span");
      rolo.className = styles.rolo!;
      rolo.append(...casas.map(c => Object.assign(document.createElement("span"), { textContent: visivel(c || " ") })));
      janela.dataset.gira = "";
      janela.append(rolo);
      const giro = rolo.animate({ translate: ["0 0", `0 ${(-100 * (casas.length - 1)) / casas.length}%`] }, { duration: duration * 1000, delay: i * stagger * 1000, easing: "cubic-bezier(0.2, 0.7, 0.1, 1)", fill: "both" });
      const parar = () => { rolo.remove(); if (!janela.querySelector(`.${styles.rolo}`)) delete janela.dataset.gira; };
      giro.onfinish = parar;
      return [() => { giro.cancel(); parar(); }];
    });
    return () => { for (const parar of feitas) parar(); };
    // Só o texto novo gira; mudar o ritmo não.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto]);

  return (
    <span className={juntar(styles.texto, className)} style={style}>
      <span className={leitor.srOnly} aria-live={announce ? "polite" : undefined} aria-atomic={announce || undefined}>{texto}</span>
      <span ref={caixa} aria-hidden="true" className={styles.janelas}>
        {letras.map((letra, i) => <span key={align === "end" ? i - letras.length : i}><span>{visivel(letra)}</span></span>)}
      </span>
    </span>
  );
}

export default SlotText;
