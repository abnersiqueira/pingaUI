"use client";

import type { CSSProperties } from "react";
import { juntar } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./text-reveal.module.css";

export interface TextRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  id?: string;
  /** Espera antes da primeira palavra, em segundos. */
  delay?: number;
}

export function TextReveal({ text, as: Etiqueta = "h2", className, id, delay = 0 }: TextRevealProps) {
  return (
    <Etiqueta id={id} className={juntar(styles.texto, className)} style={{ "--espera": `${delay}s` } as CSSProperties}>
      <span className={leitor.srOnly}>{text}</span>
      {/* Outro texto recomeça a entrada. */}
      <span key={text} aria-hidden="true">
        {text.split(/\s+/).map((palavra, i) => <span key={i}>{i ? " " : ""}<span className={styles.fresta}><span style={{ "--i": i } as CSSProperties}>{palavra}</span></span></span>)}
      </span>
    </Etiqueta>
  );
}

export default TextReveal;
