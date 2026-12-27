"use client";

import { ArrowRight } from "lucide-react";
import { useId, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import type { ApprovalChange, ApprovalLabels } from "./Approval";
import styles from "./approval.module.css";
import { destacar } from "./destacar";

export const chaveDe = (m: ApprovalChange) => m.id ?? m.label;
const vazio = (v: ReactNode) => v == null || v === "" || v === false;

interface MudancasProps {
  changes: ApprovalChange[];
  /** Quantas aparecem de início. */
  max: number;
  aoVerTudo: () => void;
  edicoes: Record<string, string>;
  /** Sem ela, nada se edita. */
  aoEditar?: (chave: string, texto: string) => void;
  travado?: boolean;
  textos: ApprovalLabels;
  className?: string;
}

/** O que muda, com as palavras "Antes" e "Depois" em cada linha: seta e cor sozinhas não dizem qual é qual. */
export function Mudancas({ changes, max, aoVerTudo, edicoes, aoEditar, travado, textos: t, className }: MudancasProps) {
  const base = useId();
  const valor = (v: ReactNode, partes?: [string, string, string]) =>
    vazio(v) ? <em>{t.empty}</em> : <span>{partes ? <>{partes[0]}{partes[1] ? <mark>{partes[1]}</mark> : null}{partes[2]}</> : v}</span>;
  return (
    <div className={juntar(styles.mudancas, className)}>
      <ul role="list">
        {changes.slice(0, max).map(m => {
          const chave = chaveDe(m), depois = edicoes[chave] ?? m.after, edita = aoEditar && m.editable, id = `${base}-${chave}`;
          const partes = !edita && typeof m.before === "string" && typeof depois === "string" ? destacar(m.before, depois) : null;
          return (
            <li key={chave} data-edita={edita || undefined}>
              {edita ? <label className={styles.campo} htmlFor={id}>{m.label}</label> : <span className={styles.campo}>{m.label}</span>}
              {m.before === undefined ? null : <span className={styles.antes}><span className={styles.palavra}>{t.before}</span> {valor(m.before, partes?.[0])}</span>}
              {edita ? (
                <textarea id={id} className={styles.texto} rows={Math.min(8, Math.floor(String(depois ?? "").length / 56) + 1)} readOnly={travado} value={String(depois ?? "")} onChange={e => aoEditar!(chave, e.target.value)} />
              ) : (
                <span className={styles.depois}>
                  {m.before === undefined ? null : <><ArrowRight {...traco} size={14} className={styles.seta} /><span className={styles.palavra}>{t.after}</span>{" "}</>}
                  {valor(depois, partes?.[1])}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {changes.length > max ? <button type="button" className={styles.mais} onClick={aoVerTudo}>{t.more} {changes.length - max}</button> : null}
    </div>
  );
}
