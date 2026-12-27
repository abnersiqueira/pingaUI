"use client";

import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Vao } from "../../pecas/Vao";
import styles from "./expandable-card.module.css";

export interface ExpandableCardProps extends Omit<ComponentPropsWithoutRef<"article">, "title" | "children" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration" | "onDrag" | "onDragStart" | "onDragEnd" | "onDragOver" | "onDragLeave" | "onDragEnter" | "onDragExit" | "onDrop"> {
  title: string;
  description?: string;
  children: ReactNode;
  defaultExpanded?: boolean;
  /** Largura fechado, em px. Sem ela, ocupa o espaço que tem. */
  width?: number;
  /** Largura aberto, em px. */
  expandedWidth?: number;
}

export function ExpandableCard({ title, description, children, defaultExpanded = false, width, expandedWidth = width, className, style, onKeyDown, ...rest }: ExpandableCardProps) {
  const [aberto, setAberto] = useState(defaultExpanded), id = useId(), botao = useRef<HTMLButtonElement>(null);
  const largura = aberto ? expandedWidth : width;
  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    if (e.key !== "Escape" || !aberto || e.defaultPrevented) return;
    e.preventDefault();
    e.stopPropagation();
    setAberto(false);
    botao.current!.focus();
  };
  return (
    <article aria-labelledby={`${id}-nome`} {...rest} className={juntar(styles.cartao, className)} style={{ "--largura": largura ? `${largura}px` : undefined, ...style } as CSSProperties} data-open={aberto || undefined} onKeyDown={teclar}>
      <button ref={botao} type="button" className={styles.topo} aria-expanded={aberto} aria-controls={aberto ? id : undefined} onClick={() => setAberto(!aberto)}>
        <span className={styles.nomes}>
          <strong id={`${id}-nome`}>{title}</strong>
          {description ? <span>{description}</span> : null}
        </span>
        <ChevronDown size={18} {...traco} />
      </button>
      <Vao open={aberto}><div id={id} className={styles.corpo}>{children}</div></Vao>
    </article>
  );
}

export default ExpandableCard;
