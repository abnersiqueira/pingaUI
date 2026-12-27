"use client";

import { forwardRef, useImperativeHandle, useRef, type HTMLAttributes, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { sentinela, useGrudar } from "../../pecas/grudar";
import { useVidro } from "../../pecas/vidro";
import styles from "./sticky-bar.module.css";

export type StickyBarTone = "busy" | "warning" | "danger" | "success";
export interface StickyBarStatus {
  tone: StickyBarTone;
  /** Texto curto. Sem ele, vale o de `labels`. */
  label?: string;
}
export type StickyBarLabels = Record<StickyBarTone, string>;
export type StickyBarPart = "start" | "title" | "status" | "end" | "line" | "heading";

export interface StickyBarProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** O elemento de fora. Na página, `header` e `footer` viram ponto de referência do leitor de tela. */
  as?: "div" | "header" | "footer" | "nav";
  side?: "top" | "bottom";
  size?: "regular" | "compact";
  start?: ReactNode;
  title?: ReactNode;
  end?: ReactNode;
  /** Conteúdo próprio, no lugar de `start`, `title` e `end`. */
  children?: ReactNode;
  /** Mostra `title` grande logo abaixo da barra. Quando ele sai da tela, o texto passa para a barra. */
  collapse?: boolean;
  /** Faz do título um cabeçalho. Com `collapse`, o padrão é 1. */
  headingLevel?: 1 | 2 | 3;
  /** A linha entre a barra e o conteúdo muda de cor e de forma, com o texto na barra. */
  status?: StickyBarStatus | null;
  labels?: Partial<StickyBarLabels>;
  /** Uma classe para cada parte. */
  classNames?: Partial<Record<StickyBarPart, string>>;
}

const textos: StickyBarLabels = { busy: "Salvando…", warning: "Alterações não salvas", danger: "Sem conexão", success: "Tudo salvo" };

/** Cabeçalho ou rodapé preso à página ou à caixa que rola. Só vira vidro quando há conteúdo passando por baixo. */
export const StickyBar = forwardRef<HTMLElement, StickyBarProps>(function StickyBar({
  as = "div", side = "top", size = "regular", start, title, end, children, collapse = false, headingLevel, status, labels, classNames: c = {}, className, ...props
}, ref) {
  const barra = useRef<HTMLDivElement>(null), marca = useRef<HTMLDivElement>(null), grande = useRef<HTMLHeadingElement>(null), vidro = useVidro();
  const entrega = collapse && side === "top" && title != null && children === undefined;
  useImperativeHandle(ref, () => barra.current!);
  useGrudar(barra, marca, side, { titulo: grande, chave: `${as} ${entrega} ${size}` });

  const Fora = as as "div", Titulo = headingLevel && !entrega ? `h${headingLevel}` as const : "div", Grande = `h${headingLevel ?? 1}` as const;
  const vigia = <div ref={marca} {...sentinela(side)} />;
  // A região existe antes do texto: senão, o leitor de tela não o anuncia.
  const situacao = <span role="status" className={juntar(styles.status, c.status)}>{status ? status.label ?? labels?.[status.tone] ?? textos[status.tone] : null}</span>;
  return (
    <>
      {side === "top" ? vigia : null}
      {/* data-livre é só o começo: quem o tira e devolve é o useGrudar. */}
      <Fora data-livre="" {...props} ref={barra} className={juntar(vidro.barra, styles.bar, className)} data-depth={vidro.atributos["data-depth"]} data-side={side} data-size={size} data-tone={status?.tone}>
        {children !== undefined ? <>{children}{situacao}</> : (
          <>
            {start != null ? <div className={juntar(styles.start, c.start)}>{start}</div> : null}
            <div className={styles.text}>
              {title != null ? <Titulo className={juntar(styles.title, c.title)} aria-hidden={entrega || undefined}>{title}</Titulo> : null}
              {situacao}
            </div>
            {end != null ? <div className={juntar(styles.end, c.end)}>{end}</div> : null}
          </>
        )}
        {status ? <i className={juntar(styles.line, c.line)} data-tone={status.tone} aria-hidden="true" /> : null}
      </Fora>
      {side === "bottom" ? vigia : null}
      {entrega ? <Grande ref={grande} className={juntar(styles.heading, c.heading)}>{title}</Grande> : null}
    </>
  );
});
