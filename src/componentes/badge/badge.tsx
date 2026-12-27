"use client";

import { X } from "lucide-react";
import type { HTMLAttributes, PointerEvent, ReactNode } from "react";
import { useRef } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import sinal from "../../pecas/sinal.module.css";
import tom from "../../pecas/tom.module.css";
import { Troca } from "../../pecas/Troca";
import styles from "./badge.module.css";

export type BadgeTone = "neutral" | "success" | "info" | "warning" | "danger";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeVariant = "soft" | "outline";
/** Cor de categoria, sem sentido de situação. Vence o tom. */
export type BadgeColor = "teal" | "sky" | "orchid" | "violet" | "rose" | "amber";
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  /** Ocupa o lugar do ponto. */
  icon?: ReactNode;
  dot?: boolean;
  color?: BadgeColor;
  variant?: BadgeVariant;
  onRemove?: () => void;
  removeLabel?: string;
  /** O mesmo que `variant="outline"`. */
  outline?: boolean;
  /** Pontas redondas, sem seguir a forma do tema. */
  pill?: boolean;
}

const formas = { neutral: "vazada", info: "cheia", warning: "meia", success: "visto", danger: "losango" } as const;

export function Badge({ tone = "neutral", size = "md", icon, dot = false, color, variant, onRemove, removeLabel, outline = false, pill = false, className, children, onPointerEnter, ...props }: BadgeProps) {
  const texto = useRef<HTMLSpanElement>(null);
  const escrito = typeof children === "string" || typeof children === "number" ? String(children) : undefined;
  // A dica nativa só quando o texto foi cortado; a de quem usa fica.
  const conferir = (event: PointerEvent<HTMLSpanElement>) => {
    const no = texto.current;
    if (no && !props.title) {
      if (no.scrollWidth > no.clientWidth) event.currentTarget.title = no.textContent!;
      else event.currentTarget.removeAttribute("title");
    }
    onPointerEnter?.(event);
  };
  return (
    <span {...props} className={juntar(tom.tom, styles.badge, className)} data-tone={color ? undefined : tone} data-color={color} data-size={size} data-outline={outline || variant === "outline" || undefined} data-pill={pill || undefined} onPointerEnter={conferir}>
      <Troca chave={`${escrito} ${color ?? tone} ${dot} ${!!icon}`} className={styles.corpo}>
        <span className={styles.linha}>
          {icon ? <span className={styles.icone} aria-hidden="true">{icon}</span> : dot ? <i className={`${sinal.sinal} ${styles.dot}`} data-forma={color ? "cheia" : formas[tone]} aria-hidden="true" /> : null}
          <span ref={texto} className={styles.texto}>{children}</span>
        </span>
      </Troca>
      {onRemove ? <button type="button" className={styles.remover} aria-label={removeLabel ?? `Remover ${escrito ?? ""}`.trim()} onClick={onRemove}><X size={12} {...traco} /></button> : null}
    </span>
  );
}

export default Badge;
