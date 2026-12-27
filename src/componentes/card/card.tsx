"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { Dialog } from "../dialog/Dialog";
import styles from "./card.module.css";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  title: string;
  description?: string;
  /** Em cima, de ponta a ponta. */
  media?: ReactNode;
  action?: ReactNode;
  avatar?: ReactNode;
  meta?: ReactNode;
  status?: string;
  /** O resto, em uma janela que o cartão inteiro abre. */
  details?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Card({ title, description, media, action, avatar, meta, status, details, open, defaultOpen = false, onOpenChange, children, className, ...props }: CardProps) {
  const id = useId(), [aberta, mudar] = useValor(open, defaultOpen, onOpenChange), temMais = details !== undefined && details !== null;
  const nomes = meta || status ? <span className={styles.nomes}>{meta ? <span>{meta}</span> : null}{status ? <small role="status">{status}</small> : null}</span> : null;
  return (
    <article aria-labelledby={id} {...props} className={juntar(styles.cartao, className)} data-abre={temMais || undefined}>
      {media ? <div className={styles.midia}>{media}</div> : null}
      <div className={styles.corpo}>
        <h3 id={id}>{temMais ? <button type="button" className={styles.abre} aria-haspopup="dialog" aria-expanded={aberta} onClick={() => mudar(true)}>{title}</button> : title}</h3>
        {description ? <p>{description}</p> : null}
        {children}
        {avatar || nomes || action ? <div className={styles.pe}>{avatar}{nomes}{action ? <span className={styles.acao}>{action}</span> : null}</div> : null}
      </div>
      {temMais ? (
        <Dialog open={aberta} onOpenChange={mudar} title={title} description={description} closeLabel="Fechar visualização rápida">
          {nomes}
          <div className={styles.mais}>{details}</div>
        </Dialog>
      ) : null}
    </article>
  );
}
