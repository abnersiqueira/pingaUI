"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { traco } from "../../pecas/icone";
import toque from "../../pecas/toque.module.css";
import styles from "./pagination.module.css";

export interface PaginationProps {
  /** A primeira é 1. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  label?: string;
}

const vista = 5;

export function Pagination({ page, pageCount, onPageChange, label = "Paginação" }: PaginationProps) {
  // A atual no meio, menos perto das pontas.
  const primeira = Math.max(1, Math.min(page - Math.floor(vista / 2), pageCount - vista + 1));
  const botao = `${toque.toque} ${styles.botao}`;
  const seta = (passo: 1 | -1) => {
    const fim = passo < 0 ? page <= 1 : page >= pageCount, Icone = passo < 0 ? ChevronLeft : ChevronRight;
    // aria-disabled: chegando à ponta pelo teclado, o foco não se perde.
    return <button type="button" className={botao} aria-label={passo < 0 ? "Página anterior" : "Próxima página"} aria-disabled={fim || undefined} onClick={() => { if (!fim) onPageChange(page + passo); }}><Icone size={16} {...traco} /></button>;
  };
  return (
    <nav aria-label={label} className={styles.raiz}>
      {seta(-1)}
      {Array.from({ length: Math.min(vista, Math.max(0, pageCount)) }, (_, i) => primeira + i).map(n => (
        <button key={n} type="button" className={botao} aria-label={`Página ${n} de ${pageCount}`} aria-current={n === page ? "page" : undefined} onClick={() => { if (n !== page) onPageChange(n); }}>{n}</button>
      ))}
      {seta(1)}
    </nav>
  );
}
