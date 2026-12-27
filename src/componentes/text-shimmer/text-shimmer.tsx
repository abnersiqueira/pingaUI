"use client";

import type { CSSProperties } from "react";
import { juntar } from "../../pecas/aparencia";
import styles from "./text-shimmer.module.css";

export interface TextShimmerProps {
  children: string;
  /** Desligado, é texto comum. */
  active?: boolean;
  /** Tempo de uma passada, em segundos. */
  duration?: number;
  as?: "span" | "p" | "div" | "h2" | "h3" | "h4";
  className?: string;
  id?: string;
}

export function TextShimmer({ children, active = true, duration = 1.8, as: Etiqueta = "span", className, id }: TextShimmerProps) {
  return <Etiqueta id={id} className={juntar(styles.texto, className)} data-active={active || undefined} style={{ "--passada": `${duration}s` } as CSSProperties}>{children}</Etiqueta>;
}

export default TextShimmer;
