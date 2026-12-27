"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import toque from "../../pecas/toque.module.css";
import { Tooltip } from "../tooltip/tooltip";
import { useBarra } from "./contexto";
import css from "./toolbar.module.css";

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Nome da ação: vira o nome acessível, a dica e a linha do menu "Mais". */
  label: string;
  icon?: ReactNode;
  /** Com ela, o botão liga e desliga. */
  pressed?: boolean;
  /** Mostra o nome ao lado do ícone. */
  showLabel?: boolean;
  /** Aparece na dica e no menu. Quem ouve a tecla é o sistema. */
  shortcut?: string;
}

export const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(function ToolbarButton({ label, icon, pressed, showLabel, shortcut, disabled, className, children, onClick, onFocus, ...props }, ref) {
  const { dica } = useBarra();
  return (
    <Tooltip side={dica} disabled={showLabel && !shortcut} content={shortcut ? <>{label}<span className={css.atalho}>{shortcut}</span></> : label}>
      <button
        type="button" ref={ref} aria-label={label} aria-pressed={pressed} data-atalho={shortcut} {...props}
        className={juntar(toque.toque, css.botao, className)}
        // Desligado, continua na fila das setas: quem não enxerga descobre que ele existe, e o foco não se perde quando "Desfazer" acaba.
        aria-disabled={disabled || undefined}
        onClick={event => { if (disabled) { event.preventDefault(); event.stopPropagation(); } else onClick?.(event); }}
        // O foco que a barra devolve depois de um clique não abre a dica.
        onFocus={event => { onFocus?.(event); if (!event.currentTarget.matches(":focus-visible")) event.preventDefault(); }}
      >
        {icon}{showLabel ? <span>{label}</span> : null}{children}
      </button>
    </Tooltip>
  );
});
