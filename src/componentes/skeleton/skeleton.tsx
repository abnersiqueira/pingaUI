"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { juntar } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import styles from "./skeleton.module.css";

export interface SkeletonProps {
  label?: string;
  /** De 1 a 6. */
  lines?: number;
  avatar?: boolean;
  className?: string;
  /** O conteúdo pronto. Fica fora da página enquanto `loading`. */
  children?: ReactNode;
  loading?: boolean;
}

const larguras = ["48%", "100%", "72%"];

export function Skeleton({ label = "Carregando…", lines = 3, avatar = false, className, children, loading = true }: SkeletonProps) {
  const raiz = useRef<HTMLDivElement>(null);
  useGuardarFoco(raiz);
  if (!loading && children === undefined) return null;
  const quantas = Math.min(6, Math.max(1, Math.round(lines) || 1));
  return (
    <div ref={raiz} tabIndex={-1} className={juntar(styles.raiz, className)} aria-busy={loading || undefined}>
      <Troca chave={String(loading)} eixo="height" seco={loading} className={styles.troca}>
        {loading ? (
          <span className={styles.forma}>
            <span className={leitor.srOnly}>{label}</span>
            {avatar ? <span className={styles.avatar} /> : null}
            <span className={styles.linhas}>{Array.from({ length: quantas }, (_, i) => <span key={i} className={styles.line} style={{ "--i": i, width: larguras[i % 3] } as CSSProperties} />)}</span>
          </span>
        ) : children}
      </Troca>
    </div>
  );
}

export default Skeleton;
