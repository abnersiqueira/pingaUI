"use client";

import { ArrowDown, File as Folha, RotateCcw, SmilePlus } from "lucide-react";
import { forwardRef, Fragment, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { calmo } from "../../pecas/letras";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Avatar } from "../avatar/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import styles from "./chat-thread.module.css";
import { ChatComposer, type ChatComposerHandle } from "./Composer";
import { formatBytes, padrao, type ChatAttachment, type ChatDraft, type ChatMessage, type ChatParticipant, type ChatReaction, type ChatThreadLabels } from "./tipos";

export { ChatComposer, formatBytes };
export type { ChatComposerHandle, ChatComposerProps } from "./Composer";
export type { ChatAttachment, ChatComposerLabels, ChatDraft, ChatMessage, ChatMessageStatus, ChatParticipant, ChatReaction, ChatThreadLabels } from "./tipos";

export interface ChatThreadHandle {
  scrollToBottom: (smooth?: boolean) => void;
  focusComposer: () => void;
}
export interface ChatThreadProps {
  participants: ChatParticipant[];
  currentUserId: string;
  /** Com ela, o app é dono da lista: ponha nela o que `onSend` e `onReact` avisam. */
  messages?: ChatMessage[];
  defaultMessages?: ChatMessage[];
  /** Os ids de quem está digitando. */
  typing?: string[];
  /** Até onde cada pessoa leu: id da pessoa e id da mensagem. */
  readBy?: Record<string, string>;
  /** Com uma promessa e sem `messages`, a mensagem mostra o envio, e a falha oferece tentar de novo. */
  onSend?: (draft: ChatDraft) => void | Promise<void>;
  onReact?: (messageId: string, emoji: string) => void;
  onRetry?: (messageId: string) => void;
  /** As opções de reação. Vazio tira as reações. */
  reactions?: string[];
  placeholder?: string;
  /** `false` tira o campo de escrever. */
  composer?: boolean;
  allowAttachments?: boolean;
  accept?: string;
  /** Mensagens seguidas da mesma pessoa, dentro deste tempo em ms, ficam juntas. */
  groupWindow?: number;
  locale?: string;
  label?: string;
  labels?: ChatThreadLabels;
  className?: string;
}

const DEFAULT_REACTIONS = ["👍", "❤️", "😂", "🎉", "😮"], nenhum: string[] = [];
/** Perto do fim, a conversa acompanha o que chega. */
const PERTO = 48;

function reagir(lista: ChatReaction[] = [], emoji: string) {
  const atual = lista.find(r => r.emoji === emoji);
  if (!atual) return [...lista, { emoji, count: 1, mine: true }];
  return lista.map(r => (r.emoji === emoji ? { ...r, mine: !r.mine, count: r.count + (r.mine ? -1 : 1) } : r)).filter(r => r.count > 0);
}

function escritores(locale: string) {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, o);
  return { hora: f({ hour: "2-digit", minute: "2-digit" }), semana: f({ weekday: "long" }), dia: f({ day: "numeric", month: "long" }), diaComAno: f({ day: "numeric", month: "long", year: "numeric" }), tudo: f({ dateStyle: "medium", timeStyle: "short" }) };
}

const Anexo = ({ a }: { a: ChatAttachment }) => a.kind === "image" && a.url
  ? <a className={styles.foto} href={a.url} target="_blank" rel="noreferrer"><img src={a.url} alt={a.alt ?? a.name} width={a.width} height={a.height} loading="lazy" /></a>
  : <a className={styles.arquivo} href={a.url} download={a.name} target="_blank" rel="noreferrer"><Folha {...traco} size={18} /><span><b>{a.name}</b>{a.size === undefined ? null : <small>{formatBytes(a.size)}</small>}</span></a>;

export const ChatThread = forwardRef<ChatThreadHandle, ChatThreadProps>(function ChatThread({ participants, currentUserId, messages, defaultMessages = [], typing = nenhum, readBy, onSend, onReact, onRetry, reactions = DEFAULT_REACTIONS, placeholder = "Mensagem", composer = true, allowAttachments = true, accept, groupWindow = 5 * 60_000, locale = "pt-BR", label = "Conversa", labels, className }, ref) {
  const t = { ...padrao, ...labels }, [minhas, setMinhas] = useState(defaultMessages), lista = messages ?? minhas;
  const rolagem = useRef<HTMLDivElement>(null), dentro = useRef<HTMLOListElement>(null), campo = useRef<ChatComposerHandle>(null);
  const pessoas = useMemo(() => new Map(participants.map(p => [p.id, p])), [participants]), escrever = useMemo(() => escritores(locale), [locale]);
  const nomeDe = (id: string) => pessoas.get(id)?.name ?? t.unknownAuthor;
  // O servidor não sabe que dia é hoje para quem lê.
  const [agora, setAgora] = useState<number>();
  useEffect(() => { setAgora(Date.now()); }, [lista]);

  // O que chegou no fim entra com movimento. O histórico, que entra no começo, e uma conversa trocada aparecem parados.
  const ids = lista.map(m => m.id), [era, setEra] = useState<{ ids: string[]; novas: ReadonlySet<string>; outra: number }>({ ids, novas: new Set(), outra: 0 });
  if (ids.length !== era.ids.length || ids.some((id, i) => id !== era.ids[i])) {
    const antes = new Set(era.ids), ultima = ids.findLastIndex(id => antes.has(id)), trocou = era.ids.length > 0 && ultima < 0;
    setEra({ ids, novas: new Set(trocou || !era.ids.length ? [] : ids.slice(ultima + 1)), outra: era.outra + Number(trocou) });
  }

  const noFim = useRef(true), ancora = useRef<{ id: string; topo: number }>(undefined), [longe, setLonge] = useState(false), [porVer, setPorVer] = useState(0), indo = useRef(false);
  /** Guarda a primeira mensagem à vista e onde ela está: é por ela que a leitura fica no lugar. */
  const guardar = () => {
    const r = rolagem.current!, topo = r.scrollTop, li = [...dentro.current!.querySelectorAll<HTMLElement>("li[data-id]")].find(n => n.offsetTop + n.offsetHeight > topo);
    ancora.current = li && { id: li.dataset.id!, topo: li.offsetTop - topo };
  };
  const irAoFim = (suave = false) => { const r = rolagem.current; if (!r) return; noFim.current = true; indo.current = suave && !calmo(); if (indo.current && r.scrollTo) r.scrollTo({ top: r.scrollHeight, behavior: "smooth" }); else r.scrollTop = r.scrollHeight; };
  const manter = useEvento(() => {
    const r = rolagem.current!;
    if (noFim.current) { if (!indo.current) r.scrollTop = r.scrollHeight; return; }
    const a = ancora.current, li = a && dentro.current!.querySelector<HTMLElement>(`li[data-id="${CSS.escape(a.id)}"]`);
    if (li) { const muda = li.offsetTop - r.scrollTop - a.topo; if (Math.abs(muda) >= 1) r.scrollTop += muda; }
  });
  const aoRolar = () => {
    const r = rolagem.current!, perto = r.scrollHeight - r.clientHeight - r.scrollTop <= PERTO;
    if (indo.current && !perto) return;
    indo.current = false;
    noFim.current = perto;
    setLonge(!perto);
    if (perto) setPorVer(0);
    guardar();
  };
  const outraAntes = useRef(era.outra), vistas = useRef(era.ids);
  useIsoLayoutEffect(() => {
    const trocou = outraAntes.current !== era.outra;
    outraAntes.current = era.outra;
    if (vistas.current !== era.ids && !trocou) {
      const novas = lista.filter(m => era.novas.has(m.id));
      // Quem envia quer ver o que enviou.
      if (novas.some(m => m.authorId === currentUserId)) noFim.current = true;
      else if (!noFim.current) setPorVer(n => n + novas.length);
    }
    vistas.current = era.ids;
    if (trocou) { noFim.current = true; setPorVer(0); setLonge(false); }
    manter();
    guardar();
  }, [era]);
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    // Uma foto que chega, um campo que cresce: a leitura não sai do lugar.
    const olho = new ResizeObserver(() => { manter(); });
    olho.observe(dentro.current!);
    olho.observe(rolagem.current!);
    return () => olho.disconnect();
  }, [manter]);
  useImperativeHandle(ref, () => ({ scrollToBottom: (smooth = true) => irAoFim(smooth), focusComposer: () => campo.current?.focus() }), []);

  const rascunhos = useRef(new Map<string, ChatDraft>()), urls = useRef<string[]>([]), serie = useRef(0);
  useEffect(() => () => { for (const url of urls.current) URL.revokeObjectURL(url); }, []);
  const situacao = (id: string, status: ChatMessage["status"]) => setMinhas(l => l.map(m => (m.id === id ? { ...m, status } : m)));
  const entregar = async (id: string, draft: ChatDraft) => {
    try { await onSend?.(draft); situacao(id, "sent"); rascunhos.current.delete(id); } catch { situacao(id, "failed"); }
  };
  const enviar = (draft: ChatDraft) => {
    if (messages) { void onSend?.(draft); return; }
    const id = `local-${Date.now().toString(36)}-${serie.current++}`;
    const attachments = draft.files.map((file, i): ChatAttachment => { const url = URL.createObjectURL?.(file); if (url) urls.current.push(url); return { id: `${id}-${i}`, name: file.name, kind: file.type.startsWith("image/") ? "image" : "file", size: file.size, url }; });
    rascunhos.current.set(id, draft);
    setMinhas(l => [...l, { id, authorId: currentUserId, text: draft.text || undefined, createdAt: Date.now(), attachments, status: "sending" }]);
    void entregar(id, draft);
  };
  const tentarDeNovo = (id: string) => {
    onRetry?.(id);
    const draft = rascunhos.current.get(id);
    if (messages || !draft) return;
    situacao(id, "sending");
    void entregar(id, draft);
  };
  const aoReagir = (id: string, emoji: string) => { if (!messages) setMinhas(l => l.map(m => (m.id === id ? { ...m, reactions: reagir(m.reactions, emoji) } : m))); onReact?.(id, emoji); };

  const diaDe = (m: ChatMessage) => new Date(m.createdAt).setHours(0, 0, 0, 0);
  const nomeDoDia = (dia: number) => {
    // Arredonda: com horário de verão, um dia pode ter 23 horas.
    const hoje = agora === undefined ? undefined : new Date(agora).setHours(0, 0, 0, 0), distancia = hoje === undefined ? Infinity : Math.round((hoje - dia) / 864e5);
    if (distancia === 0) return t.today;
    if (distancia === 1) return t.yesterday;
    if (distancia > 1 && distancia < 7) return escrever.semana.format(dia);
    return (hoje !== undefined && new Date(dia).getFullYear() === new Date(hoje).getFullYear() ? escrever.dia : escrever.diaComAno).format(dia);
  };
  const ultimaMinha = lista.findLast(m => m.authorId === currentUserId && m.status !== "failed" && m.status !== "sending")?.id;
  const leram = (id: string) => Object.entries(readBy ?? {}).filter(([pessoa, ate]) => ate === id && pessoa !== currentUserId).map(([pessoa]) => pessoa);
  const digitando = typing.filter(id => id !== currentUserId);
  return (
    <div className={juntar(styles.raiz, className)}>
      <div className={styles.palco}>
        <div ref={rolagem} className={styles.rolagem} data-chat-scroller="" tabIndex={0} role="log" aria-label={label} aria-live="polite" aria-relevant="additions" onScroll={aoRolar} onWheel={() => { indo.current = false; }} onTouchStart={() => { indo.current = false; }}>
          <ol ref={dentro} key={era.outra} className={styles.lista}>
            {lista.map((m, i) => {
              const antes = lista[i - 1], depois = lista[i + 1], dia = diaDe(m), minha = m.authorId === currentUserId;
              const junto = (a?: ChatMessage, b?: ChatMessage) => Boolean(a && b && a.authorId === b.authorId && diaDe(a) === diaDe(b) && Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) <= groupWindow);
              const primeira = !junto(antes, m), ultima = !junto(m, depois), lidos = leram(m.id), autor = pessoas.get(m.authorId), quando = new Date(m.createdAt), vale = !Number.isNaN(quando.getTime());
              const estado = m.status === "failed" || m.status === "sending" ? m.status : minha && m.id === ultimaMinha && !lidos.length ? m.status : undefined;
              return (
                <Fragment key={m.id}>
                  {vale && (!antes || diaDe(antes) !== dia) ? <li className={styles.dia} suppressHydrationWarning><span>{nomeDoDia(dia)}</span></li> : null}
                  <li className={styles.linha} data-id={m.id} data-minha={minha || undefined} data-primeira={primeira || undefined} data-ultima={ultima || undefined} data-entra={era.novas.has(m.id) || undefined}>
                    {minha ? null : <span className={styles.rosto} aria-hidden="true">{ultima ? <Avatar name={nomeDe(m.authorId)} src={autor?.avatar} size="sm" /> : null}</span>}
                    <div className={styles.mensagem}>
                      {primeira ? <p className={styles.cabeca}>{minha ? <span className={leitor.srOnly}>{nomeDe(m.authorId)}</span> : <span>{nomeDe(m.authorId)}</span>}{vale ? <time dateTime={quando.toISOString()} suppressHydrationWarning>{escrever.hora.format(quando)}</time> : null}</p> : null}
                      <div className={styles.meio}>
                        <div className={styles.baloes} title={vale ? escrever.tudo.format(quando) : undefined} suppressHydrationWarning>
                          {m.attachments?.map(a => <Anexo key={a.id} a={a} />)}
                          {m.text ? <div className={styles.balao}>{m.text}</div> : null}
                        </div>
                        {reactions.length && m.status !== "failed" && m.status !== "sending" ? <Reagir opcoes={reactions} titulo={t.addReaction} nomear={t.reactWith} minhas={m.reactions} usar={emoji => aoReagir(m.id, emoji)} /> : null}
                      </div>
                      {m.reactions?.length ? <ul className={styles.reacoes} aria-label={t.reactions}>{m.reactions.map(r => <li key={r.emoji}><button type="button" className={toque.toque} aria-pressed={Boolean(r.mine)} aria-label={t.reactionCount(r.emoji, r.count, Boolean(r.mine))} onClick={() => aoReagir(m.id, r.emoji)}><span aria-hidden="true">{r.emoji}</span><Numero texto={r.count.toLocaleString(locale)} valor={r.count} /></button></li>)}</ul> : null}
                      {estado ? <span className={styles.estado} data-status={estado}>{t[estado]}{estado === "failed" ? <button type="button" onClick={() => tentarDeNovo(m.id)}><RotateCcw {...traco} size={12} />{t.retry}</button> : null}</span> : null}
                      {lidos.length ? <span className={styles.lidos} role="img" aria-label={t.readBy(lidos.map(nomeDe))}>{lidos.slice(0, 5).map(id => <span key={id} aria-hidden="true"><Avatar name={nomeDe(id)} src={pessoas.get(id)?.avatar} size="sm" /></span>)}{lidos.length > 5 ? <small aria-hidden="true">+{lidos.length - 5}</small> : null}</span> : null}
                    </div>
                  </li>
                </Fragment>
              );
            })}
            {digitando.length ? <li key="digitando" className={styles.linha} data-primeira="" data-ultima="" data-entra=""><span className={styles.rosto} aria-hidden="true"><Avatar name={nomeDe(digitando[0]!)} src={pessoas.get(digitando[0]!)?.avatar} size="sm" /></span><span className={`${styles.balao} ${styles.pontos}`} aria-hidden="true"><i /><i /><i /></span></li> : null}
          </ol>
        </div>
        <button type="button" className={`${toque.toque} ${styles.descer}`} data-aberto={longe || undefined} tabIndex={longe ? 0 : -1} aria-hidden={longe ? undefined : true} aria-label={porVer ? undefined : t.jumpToLatest} onClick={() => irAoFim(true)}>{porVer ? <span>{t.newMessages(porVer)}</span> : null}<ArrowDown {...traco} size={16} /></button>
        <span className={leitor.srOnly} role="status">{digitando.length ? t.typing(digitando.map(nomeDe)) : ""}</span>
      </div>
      {composer ? <ChatComposer ref={campo} onSend={enviar} placeholder={placeholder} allowAttachments={allowAttachments} accept={accept} labels={labels} /> : null}
    </div>
  );
});

function Reagir({ opcoes, titulo, nomear, minhas, usar }: { opcoes: string[]; titulo: string; nomear: (emoji: string) => string; minhas?: ChatReaction[]; usar: (emoji: string) => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger className={`${toque.toque} ${styles.reagir}`} aria-label={titulo}><SmilePlus {...traco} size={16} /></PopoverTrigger>
      <PopoverContent side="top" align="center" aria-label={titulo} className={styles.opcoes}>
        {opcoes.map(emoji => <button key={emoji} type="button" className={toque.toque} aria-label={nomear(emoji)} aria-pressed={Boolean(minhas?.some(r => r.emoji === emoji && r.mine))} onClick={() => { usar(emoji); setAberto(false); }}>{emoji}</button>)}
      </PopoverContent>
    </Popover>
  );
}

export default ChatThread;
