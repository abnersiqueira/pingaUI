"use client";

import { memo } from "react";
import { juntar } from "../../pecas/aparencia";
import { Cartao, Sugestao, type AcoesDoCartao } from "./Cartao";
import styles from "./kanban.module.css";
import type { KanbanLabels } from "./textos";
import type { KanbanProps, KanbanSuggestion } from "./tipos";

export interface Proposta { sugestao: KanbanSuggestion; /** Título da coluna de destino. */ destino: string; bloqueada: boolean }

export interface ListaProps<T> extends AcoesDoCartao, Pick<KanbanProps<T>, "renderItem" | "getItemLabel" | "classNames"> {
  coluna: string;
  /** O nome da lista: o título à vista ou, com cabeçalho próprio, o texto dele. */
  tituloId?: string;
  titulo?: string;
  ids: string[];
  porId: ReadonlyMap<string, T>;
  textos: KanbanLabels;
  instrucoes: string;
  propostas: ReadonlyMap<string, Proposta>;
  recusavel: boolean;
  aoDecidir: (sugestao: KanbanSuggestion, aceitar: boolean) => void;
  pendentes: ReadonlyMap<string, unknown>;
  /** Os três só vêm preenchidos na coluna em que o cartão está. */
  pego?: string;
  vaga: boolean;
  oculto?: string;
  esperando: boolean;
}

function ListaDeCartoes<T>({ coluna, tituloId, titulo, ids, porId, textos, instrucoes, propostas, recusavel, aoDecidir, pendentes, pego, vaga, oculto, esperando, renderItem, getItemLabel, classNames: c = {}, ...acoes }: ListaProps<T>) {
  const nome = (id: string) => getItemLabel(porId.get(id)!);
  const linhas = ids.map(id => {
    const proposta = propostas.get(id);
    return (
      <Cartao
        key={id} id={id} item={porId.get(id)!} nome={nome(id)} renderItem={renderItem} textos={textos} instrucoes={instrucoes} className={c.card} {...acoes}
        espera={pendentes.has(id)} pego={pego === id} vaga={vaga && pego === id} oculto={oculto === id}
        abaixo={proposta ? <Sugestao nome={nome(id)} {...proposta} textos={textos} className={c.suggestion} recusavel={recusavel} aoDecidir={aoDecidir} /> : undefined}
      />
    );
  });
  for (const { sugestao: s, bloqueada } of propostas.values())
    if (s.to === coluna && !bloqueada) linhas.splice(s.index ?? 0, 0, <li key={`lugar-${s.itemId}`} data-lugar="" aria-hidden="true" className={juntar(styles.lugar, c.ghost)}>{nome(s.itemId)}</li>);
  return (
    <ul role="list" aria-labelledby={tituloId} aria-label={titulo} className={juntar(styles.lista, c.list)}>
      {linhas}
      {esperando ? [0, 1, 2].map(i => <li key={i} data-espera="" aria-hidden="true" className={styles.cartao} />) : null}
    </ul>
  );
}
/** Durante o arraste, só se refazem a coluna de onde o cartão sai e a em que ele entra. */
export const Lista = memo(ListaDeCartoes) as unknown as typeof ListaDeCartoes;
