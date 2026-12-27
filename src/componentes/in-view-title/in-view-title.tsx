"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useNaTela } from "../../ganchos/useNaTela";
import { juntar } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./in-view-title.module.css";

export type InViewTitleVariant = "word" | "line" | "blur" | "tracking" | "wipe";
export interface InViewTitleProps {
  text: string;
  variant?: InViewTitleVariant;
  as?: "h1" | "h2" | "h3";
  /** As quebras de linha pedidas, para `line`. Sem elas, o texto é uma linha só. */
  lines?: string[];
  className?: string;
  id?: string;
  /** false: anima de novo a cada vez que volta à tela. */
  once?: boolean;
}

export function InViewTitle({ text, variant = "blur", as: Etiqueta = "h2", lines, className, id, once = true }: InViewTitleProps) {
  const titulo = useRef<HTMLHeadingElement>(null);
  // Antes do JavaScript, o título está à vista: sem ele, continuaria escondido.
  const [fase, setFase] = useState<"pronto" | "espera" | "entra">("pronto");
  useNaTela(titulo, naTela => {
    if (naTela) setFase("entra");
    else setFase(f => (f === "entra" && once ? f : "espera"));
  });
  const inteiro = variant === "tracking" || variant === "wipe", porLinha = variant === "line";
  const partes = inteiro ? [text] : porLinha ? (lines ?? [text]) : text.split(/\s+/);
  return (
    <Etiqueta ref={titulo} id={id} className={juntar(styles.titulo, className)} data-variant={variant} data-phase={fase}>
      <span className={leitor.srOnly}>{text}</span>
      <span aria-hidden="true">
        {partes.map((parte, i) => <span key={i}>{i && !porLinha ? " " : ""}<span className={styles.parte} style={{ "--i": i } as CSSProperties}>{parte}</span></span>)}
      </span>
    </Etiqueta>
  );
}

export default InViewTitle;
