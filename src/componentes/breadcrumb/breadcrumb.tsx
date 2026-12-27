"use client";

import { ChevronRight } from "lucide-react";
import type { MouseEvent } from "react";
import { PingaLink } from "../../lib/pinga-provider";
import { traco } from "../../pecas/icone";
import styles from "./breadcrumb.module.css";

export interface BreadcrumbItem { label: string; href?: string; onClick?: (event: MouseEvent<HTMLElement>) => void }
export interface BreadcrumbProps {
  /** Do começo ao fim. O último é a página atual. */
  items: BreadcrumbItem[];
  ariaLabel?: string;
}

export function Breadcrumb({ items, ariaLabel = "Trilha de navegação" }: BreadcrumbProps) {
  const passo = ({ label, href, onClick }: BreadcrumbItem, atual: boolean) => {
    if (atual) return <span className={styles.passo} aria-current="page">{label}</span>;
    if (href !== undefined) return <PingaLink className={styles.passo} href={href} onClick={onClick}>{label}</PingaLink>;
    if (onClick) return <button type="button" className={styles.passo} onClick={onClick}>{label}</button>;
    return <span className={styles.passo}>{label}</span>;
  };
  return (
    <nav aria-label={ariaLabel}>
      <ol className={styles.trilha}>
        {items.map((item, i) => (
          <li key={i}>
            {i ? <ChevronRight size={16} {...traco} /> : null}
            {passo(item, i === items.length - 1)}
          </li>
        ))}
      </ol>
    </nav>
  );
}
