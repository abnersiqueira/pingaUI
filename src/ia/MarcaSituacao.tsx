"use client";

import type { ReactNode } from "react";
import { juntar } from "../pecas/aparencia";
import type { AgentStatus } from "./situacao";
import styles from "./marca.module.css";

/** O desenho muda, e não só a cor: cada situação se reconhece em cinza e parada. */
const tracos: Record<AgentStatus, ReactNode> = {
  pending: <circle cx="9" cy="9" r="6.5" strokeDasharray="2.2 2.88" />,
  running: <><circle className={styles.trilho} cx="9" cy="9" r="6.5" /><circle className={styles.arco} cx="9" cy="9" r="6.5" /></>,
  waiting: <><circle cx="9" cy="9" r="6.5" /><path d="M7.4 6.8v4.4M10.6 6.8v4.4" /></>,
  success: <path className={styles.visto} d="m4 9.6 3.3 3.3L14 5.8" />,
  error: <path d="m5 5 8 8M13 5l-8 8" />,
  denied: <><circle cx="9" cy="9" r="6.5" /><path d="m4.6 13.4 8.8-8.8" /></>,
  cancelled: <rect x="5" y="5" width="8" height="8" rx="1.5" />,
  timeout: <><circle cx="9" cy="9" r="6.5" /><path d="M9 5.4V9l2.4 1.6" /></>,
};

/** Só o desenho: o texto da situação fica com quem usa. */
export function MarcaSituacao({ status, size = 18, className }: { status: AgentStatus; size?: number; className?: string }) {
  return <svg key={status} className={juntar(styles.marca, className)} data-status={status} width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">{tracos[status]}</svg>;
}
