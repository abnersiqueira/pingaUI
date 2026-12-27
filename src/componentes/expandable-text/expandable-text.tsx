"use client";

import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type FocusEvent, type HTMLAttributes, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import styles from "./expandable-text.module.css";

export interface ExpandableTextProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  children: ReactNode;
  /** Quantas linhas aparecem com o texto cortado. */
  lines?: number;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  moreLabel?: string;
  lessLabel?: string;
}

export function ExpandableText({ children, lines = 3, expanded, defaultExpanded = false, onExpandedChange, moreLabel = "Ler mais", lessLabel = "Mostrar menos", className, style, ...props }: ExpandableTextProps) {
  const [solto, setSolto] = useState(defaultExpanded), aberto = expanded ?? solto;
  // Até medir, vale o corte: a página do servidor não mostra o texto inteiro para depois encolher.
  const [medida, setMedida] = useState<{ cheia: number; cabe: boolean }>();
  const janela = useRef<HTMLDivElement>(null), texto = useRef<HTMLDivElement>(null), id = useId();
  const mudar = (novo: boolean) => { setSolto(novo); onExpandedChange?.(novo); };

  useIsoLayoutEffect(() => {
    const el = texto.current!;
    const medir = () => {
      const cheia = el.offsetHeight, corte = parseFloat(getComputedStyle(el).lineHeight) * lines, cabe = !(cheia > corte + 1);
      setMedida(m => (m?.cheia === cheia && m.cabe === cabe ? m : { cheia, cabe }));
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const olho = new ResizeObserver(medir);
    olho.observe(el);
    return () => olho.disconnect();
  }, [lines]);

  // Um link na parte cortada recebeu o foco: ele precisa aparecer.
  const focar = (e: FocusEvent<HTMLDivElement>) => {
    const caixa = janela.current!;
    if (aberto || !caixa.scrollTop && e.target.getBoundingClientRect().bottom <= caixa.getBoundingClientRect().bottom + 1) return;
    caixa.scrollTop = 0;
    mudar(true);
  };
  return (
    <div {...props} className={juntar(styles.raiz, className)} style={{ "--linhas": lines, "--cheia": medida ? `${medida.cheia}px` : undefined, ...style } as CSSProperties}>
      <div ref={janela} id={id} className={styles.janela} data-cut={(!aberto && !medida?.cabe) || undefined} onFocus={focar}>
        <div ref={texto} className={styles.texto}>{children}</div>
      </div>
      {medida && !medida.cabe ? (
        <button type="button" className={styles.botao} aria-expanded={aberto} aria-controls={id} onClick={() => mudar(!aberto)}>
          {aberto ? lessLabel : moreLabel}
          <ChevronDown size={16} {...traco} />
        </button>
      ) : null}
    </div>
  );
}

export default ExpandableText;
