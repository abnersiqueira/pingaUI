"use client";

import { Children, forwardRef, useId, type ElementType, type HTMLAttributes, type ReactNode } from "react";
import styles from "./item.module.css";

export interface ItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "onSelect" | "children"> {
  title: ReactNode;
  description?: ReactNode;
  /** Antes do texto: Avatar, ícone ou imagem. */
  media?: ReactNode;
  /** Depois do texto: hora, contagem ou situação. */
  meta?: ReactNode;
  /** Botões da linha. Têm o próprio clique. */
  actions?: ReactNode;
  /** A linha inteira leva a este endereço. */
  href?: string;
  /** O link do roteador do sistema, como o do Next. */
  linkAs?: ElementType;
  /** A linha inteira vira um botão. */
  onSelect?: () => void;
  selected?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
}

export const Item = forwardRef<HTMLDivElement, ItemProps>(function Item(
  { title, description, media, meta, actions, href, linkAs: Link = "a", onSelect, selected, disabled = false, size = "md", className, ...props }, ref,
) {
  const descricao = useId();
  const alvo = { className: styles.alvo, "aria-describedby": description ? descricao : undefined };
  return (
    <div ref={ref} className={[styles.item, styles[size], className].filter(Boolean).join(" ")} data-selected={selected || undefined} data-disabled={disabled || undefined} {...props}>
      {media ? <span className={styles.media}>{media}</span> : null}
      <div className={styles.texto}>
        <div className={styles.titulo}>
          {/* O alvo cobre a linha pelo ::after: assim as ações nunca ficam dentro de um link ou de um botão. */}
          {href !== undefined && !disabled ? <Link {...alvo} href={href} aria-current={selected ? "true" : undefined}>{title}</Link>
            : onSelect && href === undefined ? <button {...alvo} type="button" disabled={disabled} aria-pressed={selected} onClick={() => onSelect()}>{title}</button>
              : title}
        </div>
        {description ? <div id={descricao} className={styles.descricao}>{description}</div> : null}
      </div>
      {meta ? <div className={styles.meta}>{meta}</div> : null}
      {actions ? <div className={styles.acoes}>{actions}</div> : null}
    </div>
  );
});

export interface ItemGroupProps extends HTMLAttributes<HTMLUListElement> {
  label?: string;
  /** Linha fina entre os itens. */
  divided?: boolean;
}

export const ItemGroup = forwardRef<HTMLUListElement, ItemGroupProps>(function ItemGroup({ label, divided = false, className, children, ...props }, ref) {
  return (
    // role: sem marcadores, o Safari deixa de tratar a <ul> como lista.
    <ul ref={ref} role="list" aria-label={label} className={[styles.grupo, className].filter(Boolean).join(" ")} data-divided={divided || undefined} {...props}>
      {Children.toArray(children).map((filho, i) => <li key={typeof filho === "object" && "key" in filho ? filho.key : i}>{filho}</li>)}
    </ul>
  );
});
