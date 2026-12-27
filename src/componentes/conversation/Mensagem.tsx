"use client";

import { Check, ChevronLeft, ChevronRight, Copy, Pencil, RefreshCw, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { forwardRef, memo, useEffect, useRef, useState, type ButtonHTMLAttributes, type ComponentType } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import type { AgentStatus } from "../../ia/situacao";
import { iniciais } from "../../lib/iniciais";
import { juntar } from "../../pecas/aparencia";
import { semAcento } from "../../pecas/busca";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Button } from "../button/Button";
import { copiar } from "../copy-button/copiar";
import { emAndamento, nomeDoDia } from "./linhas";
import type { ConversationLabels, ConversationMessage, ConversationProps, ConversationRole, ConversationSide } from "./tipos";
import styles from "./conversation.module.css";

/** O que vale para todas as linhas. É um objeto só, que não muda de um token para o outro: por isso cada linha pode ser `memo`. */
export interface Comum<M extends ConversationMessage> extends Pick<ConversationProps<M>, "renderMessage" | "renderAvatar" | "renderActions" | "renderDay" | "getText"> {
  t: ConversationLabels;
  classNames: NonNullable<ConversationProps<M>["classNames"]>;
  variant: NonNullable<ConversationProps<M>["variant"]>;
  ownRole: ConversationRole;
  sides: Partial<Record<ConversationRole, ConversationSide>>;
  avatars: boolean;
  copyable: boolean;
  hoje: Date;
  /** Quais ações existem. As funções abaixo são sempre as mesmas. */
  pode: Record<"editar" | "refazer" | "continuar" | "reenviar" | "versao" | "avaliar", boolean>;
  editar: (id: string, texto: string) => void | Promise<void>;
  refazer: (id: string) => void;
  continuar: (id: string) => void;
  reenviar: (id: string) => void;
  versao: (id: string, indice: number) => void;
  avaliar: (id: string, valor: "up" | "down") => void;
  falar: (texto: string) => void;
}

interface Props<M extends ConversationMessage> {
  m: M;
  chave: string;
  indice: number;
  total: number;
  /** Primeira de uma sequência da mesma pessoa. */
  comeca: boolean;
  /** Dia da próxima mensagem, se for outro. */
  proximoDia: number | null;
  /** A seguinte é da mesma sequência. */
  junta: boolean;
  nova: boolean;
  ultima: boolean;
  /** O texto buscado, na mensagem em que a busca está. */
  achado: string;
  /** O trilho acabou de levar até aqui. */
  apontada: boolean;
  editando: boolean;
  aoEditar: (chave: string, editando: boolean) => void;
  medir: (el: HTMLDivElement | null) => void;
  c: Comum<M>;
}

interface AcaoProps extends ButtonHTMLAttributes<HTMLButtonElement> { nome: string; Icone: ComponentType<{ size?: number }> }
export const Acao = forwardRef<HTMLButtonElement, AcaoProps>(function Acao({ nome, Icone, ...props }, ref) {
  return <button ref={ref} type="button" className={`${toque.toque} ${styles.acao}`} aria-label={nome} title={nome} {...props}><Icone {...traco} size={16} /></button>;
});

export function Dia<M extends ConversationMessage>({ dia, c }: { dia: number; c: Comum<M> }) {
  return <div className={juntar(styles.dia, c.classNames.day)}>{c.renderDay ? c.renderDay(new Date(dia)) : <span>{nomeDoDia(dia, c.hoje, c.t)}</span>}</div>;
}

function Edicao({ texto: original, t, salvar, fechar }: { texto: string; t: ConversationLabels; salvar: (texto: string) => void | Promise<void>; fechar: () => void }) {
  const [texto, setTexto] = useState(original), [estado, setEstado] = useState<"parado" | "salvando" | "falhou">("parado");
  const caixa = useRef<HTMLDivElement>(null), campo = useRef<HTMLTextAreaElement>(null);
  useIsoLayoutEffect(() => { campo.current!.focus({ preventScroll: true }); campo.current!.setSelectionRange(original.length, original.length); }, []);
  useIsoLayoutEffect(() => { const el = campo.current!; el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; }, [texto]);
  useEsc(estado !== "salvando", () => { if (!caixa.current?.contains(document.activeElement)) return false; fechar(); });
  const enviar = async () => {
    const novo = texto.trim();
    if (estado === "salvando") return;
    if (!novo) { campo.current!.focus(); return; }
    if (novo === original) { fechar(); return; }
    setEstado("salvando");
    try { await salvar(novo); fechar(); } catch { setEstado("falhou"); }
  };
  return (
    <div
      ref={caixa} className={styles.edicao}
      onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) { e.preventDefault(); void enviar(); } }}
    >
      <textarea
        ref={campo} rows={1} aria-label={t.editField} value={texto} readOnly={estado === "salvando"} onChange={e => setTexto(e.target.value)}
      />
      {estado === "falhou" ? <p role="alert" className={styles.erro}>{t.saveError}</p> : null}
      <div className={styles.botoes}>
        <Button size="sm" variant="ghost" disabled={estado === "salvando"} onClick={fechar}>{t.cancel}</Button>
        <Button size="sm" loading={estado === "salvando"} onClick={() => void enviar()}>{estado === "salvando" ? t.saving : t.save}</Button>
      </div>
    </div>
  );
}

const marcas: Partial<Record<string, AgentStatus>> = { pending: "running", running: "running", error: "error", interrupted: "timeout", truncated: "cancelled", cancelled: "cancelled" };

/** Pinta o texto buscado sem mexer no HTML da mensagem, que é de quem usa. Navegador sem o recurso mostra só a linha marcada. */
function pintar(raiz: HTMLElement, termo: string) {
  if (!termo || typeof Highlight === "undefined" || !CSS.highlights) return;
  const faixas: Range[] = [], andar = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (andar.nextNode()) {
    const no = andar.currentNode as Text, texto = semAcento(no.data);
    // Se tirar o acento mudou o tamanho, as posições não batem: melhor não pintar do que pintar errado.
    if (texto.length !== no.data.length) continue;
    for (let i = texto.indexOf(termo); i >= 0; i = texto.indexOf(termo, i + termo.length)) {
      const faixa = document.createRange();
      faixa.setStart(no, i);
      faixa.setEnd(no, i + termo.length);
      faixas.push(faixa);
    }
  }
  CSS.highlights.set("g-conversation", new Highlight(...faixas));
  return () => { CSS.highlights.delete("g-conversation"); };
}

function MensagemBase<M extends ConversationMessage>({ m, chave, indice, total, comeca, junta, proximoDia, nova, ultima, achado, apontada, editando, aoEditar, medir, c }: Props<M>) {
  const { t, pode, classNames: cn } = c, status = m.status ?? "success";
  const propria = m.role === c.ownRole, aviso = m.role === "system", andando = emAndamento(m);
  const lado = c.sides[m.role] ?? (propria ? "end" : "start");
  const balao = !aviso && (c.variant === "bubbles" || (c.variant === "mixed" && m.role !== "assistant"));
  const nome = m.author?.name ?? t[m.role], data = new Date(m.createdAt);
  const [copiou, setCopiou] = useState<boolean>();
  useEffect(() => { if (copiou === undefined) return; const espera = setTimeout(() => setCopiou(undefined), 1800); return () => clearTimeout(espera); }, [copiou]);
  const conteudo = useRef<HTMLDivElement>(null), botaoEditar = useRef<HTMLButtonElement>(null), devolver = useRef(false);

  const fechar = () => { devolver.current = true; aoEditar(chave, false); };
  useIsoLayoutEffect(() => { if (!editando && devolver.current) { devolver.current = false; botaoEditar.current?.focus({ preventScroll: true }); } }, [editando]);
  useEffect(() => (achado && conteudo.current ? pintar(conteudo.current, achado) : undefined), [achado, m]);

  const situacao = propria
    ? ({ pending: t.sending, running: t.sending, error: t.notSent } as Record<string, string>)[status]
    : ({ pending: t.responding, running: t.responding, error: t.failed, cancelled: t.cancelled, interrupted: t.interrupted, truncated: t.truncated } as Record<string, string>)[status];
  const saida: [string, () => void] | null = andando || status === "success" ? null
    : propria ? (pode.reenviar ? [t.resend, () => c.reenviar(m.id)] : null)
    : status === "truncated" && pode.continuar ? [t.continue, () => c.continuar(m.id)]
    : pode.refazer ? [t.retry, () => c.refazer(m.id)] : null;
  const { index = 0, count = 0 } = m.version ?? {};
  const irVersao = (n: number) => () => { if (n >= 0 && n < count) c.versao(m.id, n); };

  return (
    <div
      ref={medir} data-index={indice} data-linha={chave} role="listitem" aria-setsize={total} aria-posinset={indice + 1}
      className={juntar(styles.linha, cn.message)} data-role={m.role} data-side={lado} data-status={status} data-first={comeca || undefined} data-joined={(junta && balao && !situacao && count < 2 && !editando) || undefined} data-found={achado || apontada ? "" : undefined}
    >
      <div className={styles.coluna} data-new={nova || undefined}>
        {c.avatars && lado === "start" && !aviso ? (
          <span className={juntar(styles.avatar, cn.avatar)} aria-hidden="true">
            {!comeca ? null : c.renderAvatar ? c.renderAvatar(m) : m.author?.avatar ? <img src={m.author.avatar} alt="" /> : <span>{iniciais(nome)}</span>}
          </span>
        ) : null}
        <div className={styles.corpo}>
          <span className={m.author && comeca && !propria ? juntar(styles.autor, cn.author) : leitor.srOnly}>{nome}<span className={leitor.srOnly}>: </span></span>
          {editando ? <Edicao texto={m.content} t={t} salvar={texto => c.editar(m.id, texto)} fechar={fechar} /> : (
            <div ref={conteudo} className={juntar(styles.conteudo, cn.content)} data-bubble={balao || undefined} data-plain={c.renderMessage ? undefined : ""} hidden={!m.content && !c.renderMessage}>
              {c.renderMessage ? c.renderMessage(m) : m.content}
            </div>
          )}
          {aviso || editando ? null : (
            <div className={juntar(styles.pe, cn.footer)} data-last={ultima || undefined}>
              {situacao ? <span className={styles.situacao}><MarcaSituacao status={marcas[status]!} size={14} />{situacao}</span> : null}
              {saida ? <button type="button" className={`${toque.toque} ${styles.saida}`} onClick={saida[1]}>{saida[0]}</button> : null}
              {count > 1 ? (
                <span className={styles.versao}>
                  <Acao nome={t.previousVersion} Icone={ChevronLeft} aria-disabled={index === 0} onClick={irVersao(index - 1)} />
                  <span>{t.version(index + 1, count)}</span>
                  <Acao nome={t.nextVersion} Icone={ChevronRight} aria-disabled={index === count - 1} onClick={irVersao(index + 1)} />
                </span>
              ) : null}
              {andando ? null : (
                <span className={styles.acoes}>
                  {c.copyable && m.content ? (
                    <Acao
                      nome={copiou ? t.copied : copiou === false ? t.copyError : t.copy} Icone={copiou ? Check : copiou === false ? X : Copy}
                      onClick={() => void copiar(c.getText ? c.getText(m) : m.content).then(() => true, () => false).then(ok => { setCopiou(ok); c.falar(ok ? t.copied : t.copyError); })}
                    />
                  ) : null}
                  {propria && pode.editar ? <Acao ref={botaoEditar} nome={t.edit} Icone={Pencil} onClick={() => aoEditar(chave, true)} /> : null}
                  {m.role === "assistant" && pode.avaliar ? (
                    <>
                      <Acao nome={t.good} Icone={ThumbsUp} aria-pressed={m.feedback === "up"} onClick={() => c.avaliar(m.id, "up")} />
                      <Acao nome={t.bad} Icone={ThumbsDown} aria-pressed={m.feedback === "down"} onClick={() => c.avaliar(m.id, "down")} />
                    </>
                  ) : null}
                  {m.role === "assistant" && pode.refazer && !saida ? <Acao nome={t.regenerate} Icone={RefreshCw} onClick={() => c.refazer(m.id)} /> : null}
                  {c.renderActions?.(m)}
                  {Number.isNaN(data.getTime()) ? null : <time dateTime={data.toISOString()}>{t.time(data)}</time>}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      {proximoDia !== null ? <Dia dia={proximoDia} c={c} /> : null}
    </div>
  );
}
/** Só redesenha quando a própria mensagem, ou algo que vale para todas, muda. */
export const Mensagem = memo(MensagemBase) as typeof MensagemBase;
