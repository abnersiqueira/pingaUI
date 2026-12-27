"use client";

import { X } from "lucide-react";
import { memo, type MouseEvent } from "react";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import toque from "../../pecas/toque.module.css";
import css from "./task-activity.module.css";
import { Marca } from "./Marca";
import type { TaskActivityStatus } from "./tipos";

/** `cancel`, `retry`, `dismiss` ou o número de uma ação do sistema. */
export type Pedido = "cancel" | "retry" | "dismiss" | number;
interface Props {
  id: string;
  titulo: string;
  detalhe?: string;
  status: TaskActivityStatus;
  situacao: string;
  progresso?: number;
  /** Os nomes das ações do sistema, um por linha. */
  acoes: string;
  /** Sem o texto, sem o botão. */
  cancelar?: string;
  repetir?: string;
  dispensar?: string;
  agir: (id: string, pedido: Pedido, evento: MouseEvent) => void;
  classe?: string;
  classeAcao?: string;
}

/** Só recebe texto e número: o sistema pode montar as tarefas de novo a cada passo, e apenas a linha que mudou é desenhada outra vez. */
export const Linha = memo(function Linha({ id, titulo, detalhe, status, situacao, progresso, acoes, cancelar, repetir, dispensar, agir, classe, classeAcao }: Props) {
  const botao = (pedido: Pedido, texto: string, extra?: string) => (
    <button key={pedido} type="button" className={juntar(toque.toque, css.acao, extra, classeAcao)} aria-label={`${texto}: ${titulo}`} aria-disabled={status === "cancelling" || undefined} onClick={e => agir(id, pedido, e)}>{texto}</button>
  );
  return (
    <li data-id={id} data-status={status} className={juntar(css.linha, classe)}>
      <Marca status={status} progresso={progresso} />
      <div className={css.texto}>
        <span className={css.nome}>{titulo}</span>{" "}
        <span className={css.detalhe}>{status === "running" ? detalhe ?? situacao : <><b>{situacao}</b>{detalhe ? `: ${detalhe}` : null}</>}</span>
      </div>
      {progresso === undefined ? null : <span className={css.conta}>{progresso}%</span>}
      {acoes || repetir || cancelar || dispensar ? (
        <div className={css.acoes}>
          {acoes ? acoes.split("\n").map((texto, i) => botao(i, texto)) : null}
          {repetir ? botao("retry", repetir) : null}
          {cancelar ? botao("cancel", cancelar, css.calma) : null}
          {dispensar ? <button type="button" className={juntar(toque.toque, fechar.fechar)} aria-label={`${dispensar}: ${titulo}`} onClick={e => agir(id, "dismiss", e)}><X size={14} {...traco} /></button> : null}
        </div>
      ) : null}
    </li>
  );
});
