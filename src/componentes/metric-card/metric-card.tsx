"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useRef, type HTMLAttributes, type ReactNode } from "react";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import tom from "../../pecas/tom.module.css";
import { Button } from "../button/Button";
import styles from "./metric-card.module.css";

export interface MetricCardLabels {
  empty: string;
  loading: string;
  loadError: string;
  loadErrorNoRetry: string;
  refreshError: string;
  retry: string;
  better: string;
  worse: string;
}
export interface MetricCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  /** `null` quando não há valor: 0 é um número. */
  value: number | null | undefined;
  format?: (value: number) => string;
  suffix?: string;
  context?: string;
  /** Texto pronto, como "+12%". O sinal no começo põe a seta. */
  change?: string;
  /** Se a variação é boa ou ruim; não vem do sinal, porque cancelamento subir é ruim. */
  changeTone?: "neutral" | "success" | "danger";
  icon?: ReactNode;
  /** Um gráfico pequeno, ao lado do número. */
  chart?: ReactNode;
  loading?: boolean;
  /** Qualquer valor mostra a falha. */
  error?: unknown;
  onRetry?: () => void;
  labels?: Partial<MetricCardLabels>;
}

const textos: MetricCardLabels = {
  empty: "Sem dados", loading: "Carregando…", loadError: "Não foi possível carregar.", loadErrorNoRetry: "Não foi possível carregar. Tente de novo em instantes.",
  refreshError: "Não foi possível atualizar.", retry: "Tentar de novo", better: "melhora", worse: "piora",
};
const emPortugues = (valor: number) => valor.toLocaleString("pt-BR");

export function MetricCard({ label, value, format = emPortugues, suffix = "", context, change, changeTone = "neutral", icon, chart, loading = false, error, onRetry, labels, className, ...props }: MetricCardProps) {
  const raiz = useRef<HTMLDivElement>(null), t = { ...textos, ...labels };
  useGuardarFoco(raiz);
  const tem = typeof value === "number" && !Number.isNaN(value), falhou = !loading && error != null && error !== false;
  const aviso = !falhou ? "" : tem ? t.refreshError : onRetry ? t.loadError : t.loadErrorNoRetry;
  const Seta = /^\s*\+/.test(change ?? "") ? ArrowUp : /^\s*[-−–]/.test(change ?? "") ? ArrowDown : null;
  const sentido = changeTone === "success" ? t.better : changeTone === "danger" ? t.worse : undefined;
  const falha = falhou ? (
    <div className={styles.falha}>
      <span aria-hidden="true">{aviso}</span>
      {onRetry ? <Button variant="secondary" size="sm" aria-label={`${t.retry}: ${label}`} onClick={onRetry}>{t.retry}</Button> : null}
    </div>
  ) : null;
  return (
    <div role="group" aria-label={label} tabIndex={-1} {...props} ref={raiz} className={juntar(styles.cartao, className)} aria-busy={loading || undefined} data-state={falhou ? "error" : loading ? (tem ? "refreshing" : "loading") : tem ? "ready" : "empty"}>
      <div className={styles.rotulo}>
        {icon ? <span className={styles.icone} aria-hidden="true">{icon}</span> : null}
        <span className={styles.text}>{label}</span>
        {change && tem ? (
          <small className={`${tom.tom} ${styles.variacao}`} data-tone={changeTone} title={sentido}>
            {Seta ? <Seta size={12} {...traco} strokeWidth={2.25} /> : null}<span>{change}</span>{sentido ? <span className={leitor.srOnly}>{sentido}</span> : null}
          </small>
        ) : null}
      </div>
      {tem || !falhou ? (
        <div className={styles.meio}>
          <div className={styles.numero}>
            {tem ? <Numero texto={format(value) + suffix} valor={value} /> : loading ? <><span className={styles.espera} /><span className={leitor.srOnly}>{t.loading}</span></> : <><span aria-hidden="true">–</span><span className={leitor.srOnly}>{t.empty}</span></>}
          </div>
          {chart && tem ? <div className={styles.grafico}>{chart}</div> : null}
        </div>
      ) : null}
      {falha ?? (context ? <p className={styles.contexto}>{context}</p> : null)}
      <span role="status" className={leitor.srOnly}>{aviso ? `${label}: ${aviso}` : ""}</span>
    </div>
  );
}
