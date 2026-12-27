"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { traco } from "../../pecas/icone";
import { Vao } from "../../pecas/Vao";
import styles from "./accordion.module.css";

export interface AccordionItem { title: string; content: ReactNode }
export interface AccordionProps {
  items: AccordionItem[];
  /** Posição do item que começa aberto; -1 deixa todos fechados. */
  defaultOpen?: number;
  size?: "md" | "lg";
}

/** Um item aberto por vez. */
export function Accordion({ items, defaultOpen = 0, size = "md" }: AccordionProps) {
  const [aberto, setAberto] = useState(defaultOpen), base = useId();
  return (
    <div className={styles.lista} data-size={size}>
      {items.map(({ title, content }, i) => {
        const ligado = aberto === i, id = `${base}${i}`;
        return (
          <div key={i} className={styles.item}>
            <h3 className={styles.titulo}>
              <button type="button" id={id} className={styles.botao} aria-expanded={ligado} aria-controls={ligado ? `${id}-texto` : undefined} onClick={() => setAberto(ligado ? -1 : i)}>
                {title}
                <ChevronDown size={18} {...traco} />
              </button>
            </h3>
            <Vao open={ligado}>
              <div role="region" id={`${id}-texto`} aria-labelledby={id} className={styles.texto}>{content}</div>
            </Vao>
          </div>
        );
      })}
    </div>
  );
}

export default Accordion;
