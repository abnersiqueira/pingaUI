"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import tom from "../../pecas/tom.module.css";
import { Vao } from "../../pecas/Vao";
import { Avatar } from "../avatar/avatar";
import { relogio } from "./dias";
import styles from "./timeline.module.css";

export interface TimelineEvent {
  id: string;
  at: string | number;
  actor?: string;
  title: string;
  meta?: string;
  /** Abre embaixo, ao clicar. */
  detail?: ReactNode;
  /** Endereço da foto. */
  avatar?: string;
  icon?: ReactNode;
  tone?: "neutral" | "success" | "danger";
}
export interface TimelineProps {
  events: TimelineEvent[];
  /** A hora de agora vem de fora: assim o servidor e o navegador escrevem o mesmo. */
  now: number;
  label: string;
  timeZone?: string;
  locale?: string;
  /** Com ela, a lista rola por dentro. */
  maxHeight?: number | string;
  /** Volta ao topo quando chega algo novo. */
  scrollToNew?: boolean;
  defaultExpanded?: string[];
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

const novidades = (n: number) => (n === 1 ? "novidade" : "novidades");

export function Timeline({ events, now, label, timeZone = "UTC", locale = "pt-BR", maxHeight, scrollToNew = true, defaultExpanded = [], headingLevel = 3, className }: TimelineProps) {
  const id = useId(), caixa = useRef<HTMLDivElement>(null), [abertos, setAbertos] = useState<ReadonlySet<string>>(() => new Set(defaultExpanded));
  const hora = useMemo(() => relogio(now, locale, timeZone), [now, locale, timeZone]), dias = useMemo(() => hora.dias(events), [events, hora]);
  const vistos = useRef<Set<string>>(undefined), [novos, setNovos] = useState<{ ids: ReadonlySet<string>; aviso: string }>({ ids: new Set(), aviso: "" });
  useEffect(() => {
    const antes = vistos.current, chegaram = antes ? events.filter(e => !antes.has(e.id)) : [];
    vistos.current = new Set(events.map(e => e.id));
    if (!chegaram.length) return;
    const topo = dias[0]?.eventos[0]?.id;
    setNovos({ ids: new Set(chegaram.map(e => e.id)), aviso: `${chegaram.length} ${novidades(chegaram.length)}: ${chegaram.map(e => [e.actor, e.title].filter(Boolean).join(" ")).join("; ")}` });
    if (scrollToNew && chegaram.some(e => e.id === topo)) caixa.current?.scrollTo?.({ top: 0, behavior: matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [events, dias, scrollToNew]);

  const linha = (e: TimelineEvent, ultima: boolean) => {
    const { iso, curto, inteiro } = hora.quando(e.at), aberto = abertos.has(e.id), alvo = `${id}-${e.id}`;
    const temMais = e.detail !== undefined && e.detail !== null;
    const conteudo = (
      <>
        <span className={styles.texto}><span>{e.actor ? <><strong>{e.actor}</strong> </> : null}{e.title}</span>{e.meta ? <small>{e.meta}</small> : null}</span>
        <time dateTime={iso} title={inteiro}><span aria-hidden="true">{curto}</span><span className={leitor.srOnly}>{inteiro}</span></time>
        {temMais ? <ChevronDown {...traco} size={16} className={styles.seta} /> : null}
      </>
    );
    return (
      <li key={e.id} className={styles.item} data-ultima={ultima || undefined} data-nova={novos.ids.has(e.id) || undefined}>
        <span className={`${tom.tom} ${styles.marca}`} data-tone={e.tone} data-tipo={e.icon ? "icone" : e.avatar ? "foto" : undefined} aria-hidden="true">{e.icon ?? (e.avatar ? <Avatar name={e.actor ?? e.title} src={e.avatar} size="sm" /> : null)}</span>
        {temMais ? (
          <div className={styles.dentro}>
            <button type="button" className={styles.linha} aria-expanded={aberto} aria-controls={aberto ? alvo : undefined} onClick={() => setAbertos(antes => { const novo = new Set(antes); if (!novo.delete(e.id)) novo.add(e.id); return novo; })}>{conteudo}</button>
            <Vao open={aberto}><div id={alvo} className={styles.detalhe}>{e.detail}</div></Vao>
          </div>
        ) : <div className={`${styles.dentro} ${styles.linha}`}>{conteudo}</div>}
      </li>
    );
  };
  return (
    <div className={juntar(styles.raiz, className)} role="region" aria-label={label}>
      <div ref={caixa} className={styles.caixa} data-rola={maxHeight === undefined ? undefined : ""} tabIndex={maxHeight === undefined ? undefined : 0} style={{ maxHeight }}>
        {dias.map(dia => (
          <section key={dia.chave} aria-labelledby={`${id}-${dia.chave}`}>
            <div className={styles.dia} role="heading" aria-level={headingLevel} id={`${id}-${dia.chave}`}>
              <span>{dia.nome}</span><span className={leitor.srOnly}>, </span><span className={styles.conta}><Numero texto={String(dia.eventos.length)} valor={dia.eventos.length} /> {novidades(dia.eventos.length)}</span>
            </div>
            <ol className={styles.lista}>{dia.eventos.map((e, i) => linha(e, i === dia.eventos.length - 1))}</ol>
          </section>
        ))}
      </div>
      <span className={leitor.srOnly} role="status">{novos.aviso}</span>
    </div>
  );
}

export default Timeline;
