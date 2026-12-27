"use client";

import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { Reservado } from "../../pecas/Reservado";
import toque from "../../pecas/toque.module.css";
import { useVidro } from "../../pecas/vidro";
import { Tooltip } from "../tooltip/tooltip";
import styles from "./floating-button-group.module.css";

export type FloatingButtonGroupVariant = "muted" | "floating";
export type FloatingButtonGroupSize = "sm" | "md";
export type FloatingButtonGroupOrientation = "horizontal" | "vertical";
export interface FloatingButtonGroupAction {
  type?: "action";
  id: string;
  /** Nome da ação, mesmo quando só o ícone aparece. */
  label: string;
  icon?: ReactNode;
  iconOnly?: boolean;
  onSelect?: () => void;
  disabled?: boolean;
  /** Com ela, o botão liga e desliga. */
  pressed?: boolean;
  /** Só aparece na dica: quem o ouve é o sistema. */
  shortcut?: string;
  /** Outros textos que este botão pode mostrar, para ele não mudar de largura. */
  reserveLabels?: readonly string[];
}
export interface FloatingButtonGroupSeparator {
  type: "separator";
  id?: string;
}
export type FloatingButtonGroupItem = FloatingButtonGroupAction | FloatingButtonGroupSeparator;
export interface FloatingButtonGroupProps {
  items: readonly FloatingButtonGroupItem[];
  label: string;
  variant?: FloatingButtonGroupVariant;
  size?: FloatingButtonGroupSize;
  orientation?: FloatingButtonGroupOrientation;
  iconOnly?: boolean;
  tooltipSide?: "top" | "bottom" | "left" | "right";
  onAction?: (id: string) => void;
  className?: string;
  style?: CSSProperties;
}

export function FloatingButtonGroup({ items, label, variant = "muted", size = "md", orientation = "horizontal", iconOnly = false, tooltipSide, onAction, className, style }: FloatingButtonGroupProps) {
  const vidro = useVidro("thin"), flutua = variant === "floating", vertical = orientation === "vertical";
  const acoes = items.filter((i): i is FloatingButtonGroupAction => i.type !== "separator");
  // Uma parada do Tab só; dentro, as setas.
  const [escolhido, setEscolhido] = useState(acoes[0]?.id), parada = acoes.some(a => a.id === escolhido) ? escolhido : acoes[0]?.id;
  const teclar = (event: KeyboardEvent<HTMLDivElement>) => {
    const botoes = [...event.currentTarget.querySelectorAll("button")], i = botoes.indexOf(event.target as HTMLButtonElement);
    const alvo = { [vertical ? "ArrowDown" : "ArrowRight"]: (i + 1) % botoes.length, [vertical ? "ArrowUp" : "ArrowLeft"]: (i - 1 + botoes.length) % botoes.length, Home: 0, End: botoes.length - 1 }[event.key];
    if (i < 0 || alvo === undefined) return;
    event.preventDefault();
    botoes[alvo]!.focus();
  };
  return (
    <div
      role="toolbar" aria-label={label} aria-orientation={orientation} style={style} data-size={size} data-orientation={orientation} onKeyDown={teclar}
      {...(flutua ? vidro.atributos : null)} className={juntar(styles.barra, flutua ? vidro.classe : styles.parada, className)}
    >
      {items.map((item, i) => {
        if (item.type === "separator") return <span key={item.id ?? `s${i}`} role="separator" aria-orientation={vertical ? "horizontal" : "vertical"} className={styles.divisa} />;
        const soIcone = (item.iconOnly ?? iconOnly) && !!item.icon;
        return (
          <Tooltip key={item.id} side={tooltipSide ?? (vertical ? "right" : "top")} disabled={!soIcone && !item.shortcut} content={<>{item.label}{item.shortcut ? <span className={styles.atalho}>{item.shortcut}</span> : null}</>}>
            <button
              type="button" className={`${toque.toque} ${styles.botao}`} aria-label={soIcone ? item.label : undefined} aria-pressed={item.pressed} aria-disabled={item.disabled || undefined} tabIndex={item.id === parada ? 0 : -1}
              onFocus={() => setEscolhido(item.id)} onClick={() => { if (!item.disabled) { item.onSelect?.(); onAction?.(item.id); } }}
            >
              {item.icon ? <span className={styles.icone} aria-hidden="true">{item.icon}</span> : null}{soIcone ? null : <Reservado texto={item.label} outros={item.reserveLabels} />}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}

export default FloatingButtonGroup;
