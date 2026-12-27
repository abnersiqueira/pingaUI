"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { ChevronDown } from "lucide-react";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import gatilho from "../../pecas/gatilho.module.css";
import { traco } from "../../pecas/icone";
import { CaixaDeMenu, Itens } from "../../pecas/MenuDeAcoes";
import { Reservado } from "../../pecas/Reservado";
import styles from "./button-group.module.css";

export type ButtonGroupVariant = "outline" | "solid";
export type ButtonGroupSize = "sm" | "md";
export type ButtonGroupOrientation = "horizontal" | "vertical";
export interface ButtonGroupItem {
  id: string;
  /** Nome da ação, mesmo quando só o ícone aparece. */
  label: string;
  /** Outros textos que este botão pode mostrar, para ele não mudar de largura. */
  reserve?: string[];
  icon?: ReactNode;
  iconOnly?: boolean;
  /** No lugar do texto. */
  content?: ReactNode;
  onSelect?: () => void;
  href?: string;
  disabled?: boolean;
}
export interface ButtonGroupMenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  href?: string;
  disabled?: boolean;
  destructive?: boolean;
}
export interface ButtonGroupMenu {
  label: string;
  items: ButtonGroupMenuItem[];
}
export interface ButtonGroupProps {
  items: ButtonGroupItem[];
  menu?: ButtonGroupMenu;
  label: string;
  variant?: ButtonGroupVariant;
  size?: ButtonGroupSize;
  orientation?: ButtonGroupOrientation;
  /** Sem espaço, os botões com ícone perdem o texto. */
  collapseLabels?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function ButtonGroup({ items, menu, label, variant = "outline", size = "md", orientation = "horizontal", collapseLabels = true, disabled = false, className, style }: ButtonGroupProps) {
  const raiz = useRef<HTMLDivElement>(null), encolhe = collapseLabels && orientation === "horizontal";
  useIsoLayoutEffect(() => {
    const el = raiz.current!;
    if (!encolhe || typeof ResizeObserver === "undefined") return;
    // Mede sempre com os textos: pela largura já encolhida, ele iria e voltaria sem parar.
    const caber = () => { el.toggleAttribute("data-curto", false); el.toggleAttribute("data-curto", el.scrollWidth > el.clientWidth + 1); };
    const olho = new ResizeObserver(caber);
    olho.observe(el.parentElement!);
    caber();
    return () => { olho.disconnect(); el.removeAttribute("data-curto"); };
  }, [encolhe, items]);
  return (
    <div ref={raiz} role="group" aria-label={label} className={juntar(styles.grupo, className)} style={style} data-variant={variant} data-size={size} data-orientation={orientation}>
      {items.map(item => {
        const parado = disabled || item.disabled, soIcone = item.iconOnly && item.icon;
        const dentro = <>{item.icon ? <span className={styles.icone} aria-hidden="true">{item.icon}</span> : null}{soIcone ? null : <span className={styles.texto} data-icone={item.icon ? "" : undefined}>{item.content ?? <Reservado texto={item.label} outros={item.reserve} />}</span>}</>;
        const comum = { className: styles.botao, "aria-label": item.icon || item.content ? item.label : undefined, title: soIcone ? item.label : undefined };
        return item.href && !parado
          ? <PingaLink key={item.id} href={item.href} {...comum} onClick={item.onSelect}>{dentro}</PingaLink>
          : <button key={item.id} type="button" {...comum} disabled={parado} onClick={item.onSelect}>{dentro}</button>;
      })}
      {menu ? (
        <Radix.Root>
          <Radix.Trigger className={juntar(styles.botao, styles.mais)} aria-label={menu.label} disabled={disabled}><ChevronDown size={16} {...traco} className={gatilho.seta} /></Radix.Trigger>
          <CaixaDeMenu align="end"><Itens itens={menu.items} /></CaixaDeMenu>
        </Radix.Root>
      ) : null}
    </div>
  );
}

export default ButtonGroup;
