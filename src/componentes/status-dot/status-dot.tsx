"use client";

import type { CSSProperties, HTMLAttributes } from "react";
import { juntar } from "../../pecas/aparencia";
import sinal from "../../pecas/sinal.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import tom from "../../pecas/tom.module.css";
import { Troca } from "../../pecas/Troca";
import styles from "./status-dot.module.css";

export type StatusDotStatus = "online" | "busy" | "away" | "degraded" | "offline";
export type StatusDotTone = "success" | "info" | "warning" | "danger" | "neutral";
export type StatusDotShape = "dot" | "ring" | "bar" | "moon" | "diamond";
export type StatusDotSize = "sm" | "md" | "lg";
export interface StatusDotProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Uma das situações prontas, ou o texto de outra. */
  status: StatusDotStatus | (string & {});
  label?: string;
  showLabel?: boolean;
  tone?: StatusDotTone;
  shape?: StatusDotShape;
  /** Um anel que se abre em volta do ponto. Só em `online`, se não for dito. */
  pulse?: boolean;
  size?: StatusDotSize;
  color?: string;
  /** Lê em voz alta quando a situação muda. */
  announce?: boolean;
}

const prontas: Record<string, [string, StatusDotTone, StatusDotShape] | undefined> = {
  online: ["Online", "success", "dot"], busy: ["Ocupado", "danger", "bar"], away: ["Ausente", "warning", "moon"], degraded: ["Instável", "warning", "diamond"], offline: ["Offline", "neutral", "ring"],
};
const formas = { dot: "cheia", ring: "vazada", bar: "barra", moon: "lua", diamond: "losango" };

export function StatusDot({ status, label, showLabel = true, tone, shape, pulse = status === "online", size = "md", color, announce = false, className, style, ...props }: StatusDotProps) {
  const [nome, tomPronto, formaPronta] = prontas[status] ?? [status, "neutral", "dot"] as const, texto = label ?? nome;
  return (
    <span role={announce ? "status" : undefined} {...props} className={juntar(tom.tom, styles.raiz, className)} data-tone={tone ?? tomPronto} data-size={size} style={color ? { ...style, "--_tom": color } as CSSProperties : style}>
      <i className={styles.ponto} data-pulse={pulse || undefined} aria-hidden="true"><i className={`${sinal.sinal} ${styles.forma}`} data-forma={formas[shape ?? formaPronta]} /></i>
      {showLabel ? <Troca chave={texto}>{texto}</Troca> : <span className={leitor.srOnly}>{texto}</span>}
    </span>
  );
}

export default StatusDot;
