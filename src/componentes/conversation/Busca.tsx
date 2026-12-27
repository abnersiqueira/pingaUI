"use client";

import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useRef } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Acao } from "./Mensagem";
import type { ConversationLabels } from "./tipos";
import styles from "./conversation.module.css";

interface Props { termo: string; mudar: (termo: string) => void; posicao: number; total: number; ir: (posicao: number) => void; fechar: () => void; t: ConversationLabels }

/** Ocupa o lugar do cabeçalho, com a mesma altura: abrir a busca não empurra a conversa. */
export function Busca({ termo, mudar, posicao, total, ir, fechar, t }: Props) {
  const caixa = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null);
  useIsoLayoutEffect(() => campo.current!.focus({ preventScroll: true }), []);
  useEsc(true, () => { if (!caixa.current?.contains(document.activeElement)) return false; fechar(); });
  const antes = () => ir((posicao - 1 + total) % total), depois = () => ir((posicao + 1) % total);
  return (
    <div ref={caixa} role="search" className={styles.busca}>
      <input
        ref={campo} type="search" aria-label={t.search} placeholder={t.search} value={termo} onChange={e => mudar(e.target.value)}
        // Começa pela mais recente: Enter segue para trás.
        onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing && total) { e.preventDefault(); if (e.shiftKey) depois(); else antes(); } }}
      />
      <span className={styles.contagem}>{!termo.trim() ? "" : total ? t.searchCount(posicao + 1, total) : t.noResults}</span>
      <Acao nome={t.previousResult} Icone={ChevronUp} aria-disabled={!total} onClick={() => { if (total) antes(); }} />
      <Acao nome={t.nextResult} Icone={ChevronDown} aria-disabled={!total} onClick={() => { if (total) depois(); }} />
      <Acao nome={t.closeSearch} Icone={X} onClick={fechar} />
    </div>
  );
}
