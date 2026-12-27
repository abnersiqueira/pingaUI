"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import tom from "../../pecas/tom.module.css";
import toque from "../../pecas/toque.module.css";
import { Vao } from "../../pecas/Vao";
import styles from "./alert.module.css";

export type AlertTone = "info" | "success" | "warning" | "danger";
export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  /** Controla se o aviso está na página; sem ela, está sempre. */
  open?: boolean;
  /** Põe o botão de fechar. */
  onDismiss?: () => void;
}

const icones = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: CircleAlert };

export function Alert({ tone = "info", title, children, open = true, onDismiss, className, role = tone === "danger" ? "alert" : "status", ...props }: AlertProps) {
  const Icone = icones[tone];
  return (
    // A região fica na página mesmo fechada: criada junto com o texto, alguns leitores de tela não a leem.
    <div role={role}>
      <Vao open={open}>
        <div {...props} className={juntar(tom.tom, styles.aviso, className)} data-tone={tone}>
          <Icone size={18} {...traco} className={styles.icone} />
          <div className={styles.textos}>
            <strong>{title}</strong>
            {children ? <div className={styles.corpo}>{children}</div> : null}
          </div>
          {onDismiss ? <button type="button" className={`${toque.toque} ${fechar.fechar} ${styles.fechar}`} aria-label="Fechar aviso" onClick={onDismiss}><X size={16} {...traco} /></button> : null}
        </div>
      </Vao>
    </div>
  );
}

export default Alert;
