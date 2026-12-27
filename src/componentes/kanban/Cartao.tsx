"use client";

import { ArrowRight, GripVertical } from "lucide-react";
import { memo, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import type { KanbanLabels } from "./textos";
import type { KanbanProps, KanbanSuggestion } from "./tipos";
import styles from "./kanban.module.css";

interface SugestaoProps {
  nome: string;
  sugestao: KanbanSuggestion;
  /** Título da coluna de destino. */
  destino: string;
  bloqueada: boolean;
  textos: KanbanLabels;
  className?: string;
  /** Sem ela, a sugestão só se vê: é a cópia que segue o ponteiro. */
  aoDecidir?: (sugestao: KanbanSuggestion, aceitar: boolean) => void;
  recusavel: boolean;
}
export function Sugestao({ nome, sugestao, destino, bloqueada, textos, className, aoDecidir, recusavel }: SugestaoProps) {
  const aceitar = textos.suggestionAccept(destino);
  return (
    <div role="group" aria-label={textos.suggestion(nome)} className={juntar(styles.sugestao, className)}>
      {sugestao.reason ? <p>{sugestao.reason}</p> : null}
      {bloqueada ? <p>{textos.suggestionBlocked(destino)}</p> : null}
      <div className={styles.decidir}>
        <button type="button" className={styles.acao} aria-label={`${aceitar}, ${nome}`} aria-disabled={bloqueada || undefined} onClick={() => { if (!bloqueada) aoDecidir?.(sugestao, true); }}>{aceitar}<ArrowRight {...traco} size={14} /></button>
        {recusavel ? <button type="button" className={styles.acao} data-leve="" aria-label={`${textos.suggestionReject}, ${nome}`} onClick={() => aoDecidir?.(sugestao, false)}>{textos.suggestionReject}</button> : null}
      </div>
    </div>
  );
}

export interface AcoesDoCartao {
  aoApertar: (e: PointerEvent<HTMLElement>, id: string) => void;
  aoAcionar: (id: string) => void;
  aoTeclar: (e: KeyboardEvent, id: string) => void;
}
interface CartaoProps<T> extends AcoesDoCartao {
  id: string;
  item: T;
  nome: string;
  renderItem: KanbanProps<T>["renderItem"];
  textos: KanbanLabels;
  instrucoes: string;
  /** O sistema ainda não respondeu ao movimento dele. */
  espera: boolean;
  pego: boolean;
  /** É o lugar aberto: o cartão mesmo está sob o ponteiro. */
  vaga: boolean;
  /** A cópia ainda está a caminho daqui. */
  oculto: boolean;
  className?: string;
  /** A sugestão, sob o conteúdo. */
  abaixo?: ReactNode;
}
function CartaoDoQuadro<T>({ id, item, nome, renderItem, textos, instrucoes, espera, pego, vaga, oculto, className, abaixo, aoApertar, aoAcionar, aoTeclar }: CartaoProps<T>) {
  return (
    <li data-cartao={id} className={juntar(styles.cartao, className)} aria-busy={espera || undefined} data-pego={pego || undefined} data-vaga={vaga || undefined} data-oculto={oculto || undefined} onPointerDown={e => aoApertar(e, id)}>
      <div className={styles.conteudo}>{renderItem(item)}</div>
      <button
        type="button" data-alca="" className={styles.alca} aria-label={textos.handle(nome)} aria-pressed={pego} aria-describedby={instrucoes} aria-disabled={espera || undefined}
        onClick={() => aoAcionar(id)} onKeyDown={e => aoTeclar(e, id)}
      ><GripVertical {...traco} size={16} /></button>
      {abaixo}
    </li>
  );
}
/** Só se redesenha quem mudou: com 1.000 cartões, cada passo do arraste mexe em um ou dois. */
export const Cartao = memo(CartaoDoQuadro) as unknown as typeof CartaoDoQuadro;
