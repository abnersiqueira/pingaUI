"use client";

import { Folder } from "lucide-react";
import { useRef, type HTMLAttributes, type ReactNode } from "react";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { juntar } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import { traco } from "../../pecas/icone";
import { Troca } from "../../pecas/Troca";
import styles from "./empty-state.module.css";

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** Sem dizer, uma pasta; `null` tira o ícone. */
  icon?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Nome da região. */
  label?: string;
}

export function EmptyState({ title, description, action, icon, headingLevel = 3, className, label, ...props }: EmptyStateProps) {
  const raiz = useRef<HTMLElement>(null), Titulo = `h${headingLevel}` as const;
  useGuardarFoco(raiz);
  return (
    <section aria-label={label} {...props} ref={raiz} tabIndex={-1} className={juntar(styles.vazio, className)}>
      {icon === null ? null : <div className={styles.icone} aria-hidden="true">{icon ?? <Folder size={20} {...traco} />}</div>}
      <Titulo className={styles.titulo}><Troca chave={title} eixo="height"><span className={styles.line}>{title}</span></Troca></Titulo>
      {description ? <p className={styles.descricao}>{typeof description === "string" ? <Troca chave={description} eixo="height"><span className={styles.line}>{description}</span></Troca> : description}</p> : null}
      {action ? <div className={styles.acao} onClickCapture={event => guardarDuploClique(event.nativeEvent)}>{action}</div> : null}
    </section>
  );
}

export default EmptyState;
