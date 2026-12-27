"use client";

import { ArrowUpRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import type { AgentStatus } from "../../ia/situacao";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import type { Fontes, Item } from "./mesa";
import type { SourcesProps, SourceStatus } from "./tipos";
import styles from "./sources.module.css";

const desenhos: Record<SourceStatus, AgentStatus> = { ready: "success", loading: "running", forbidden: "denied", unavailable: "error", outdated: "timeout" };
/** Endereço incompleto, interno ou que não é da web fica sem link. */
function lerEndereco(url = "") {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u : undefined; } catch { return undefined; }
}

interface FonteProps extends Pick<SourcesProps, "renderSource" | "onOpen"> { item: Item; fontes: Fontes; place: "panel" | "list" }

/** A mesma fonte no painel e na lista. A lista não traz o trecho, e cala o que está bem. */
export function Fonte({ item: { source, number, text }, fontes: { textos, classes, numeros }, place, renderSource, onOpen }: FonteProps) {
  const { title, origin, url, excerpt, status, note } = source, noPainel = place === "panel", endereco = lerEndereco(url);
  const abrir = (icone: ReactNode) => ({ className: juntar(styles.titulo, classes.title), onClick: (e: React.MouseEvent<HTMLElement>) => onOpen?.(source, e), children: <>{title}{icone}</> });
  const padrao = (
    <div className={classes.source}>
      <div className={styles.cabeca}>
        {numeros ? <span className={juntar(styles.numero, classes.number)}><span>{text}</span></span> : null}
        <div className={styles.texto}>
          {endereco ? <a href={endereco.href} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer" aria-label={`${title}, ${textos.newTab}`} {...abrir(<ArrowUpRight {...traco} size={14} />)} />
            : onOpen && !url ? <button type="button" {...abrir(<ChevronRight {...traco} size={14} />)} />
            : <span className={classes.title}>{title}</span>}
          {/* O endereço vem do link, e não de quem escreveu o título. */}
          {origin || endereco ? <div className={juntar(styles.origem, classes.origin)}>{origin ? <bdi>{origin}</bdi> : null}{origin && endereco ? " · " : null}{endereco ? <bdi>{endereco.host.replace(/^www\./, "")}</bdi> : null}</div> : null}
          {status && (noPainel || status !== "ready") ? <div className={juntar(styles.situacao, classes.status)} data-situacao={status}><MarcaSituacao status={desenhos[status]} size={14} /><span>{textos[status]}{noPainel && note ? `. ${note}` : null}</span></div> : null}
        </div>
      </div>
      {noPainel && excerpt && status !== "forbidden" ? <blockquote className={juntar(styles.trecho, classes.excerpt)}>{excerpt}</blockquote> : null}
    </div>
  );
  const deFora = renderSource?.(source, { place, number, children: padrao });
  return deFora === undefined ? padrao : <>{deFora}</>;
}
