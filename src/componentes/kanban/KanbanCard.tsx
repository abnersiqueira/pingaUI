"use client";

import { CalendarDays, Check, Clock, TriangleAlert, type LucideIcon } from "lucide-react";
import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { contrastRatio, type HexColor } from "../../tema/cor";
import styles from "./kanban-card.module.css";

export type KanbanCardTone = "neutral" | "success" | "warning" | "danger";
/** Um texto curto, com o tom do que ele quer dizer. O tom traz um ícone, para não depender da cor. */
export interface KanbanCardNote { label: string; tone?: KanbanCardTone }
export interface KanbanCardOwner { name: string; /** Sem elas, a primeira letra do primeiro e do último nome. */ initials?: string; color?: HexColor; /** A IA é um quadrado de cantos suaves, e a pessoa, um círculo. */ ai?: boolean }
export interface KanbanCardTag { label: string; /** Qualquer cor CSS. */ color?: string }
export type KanbanCardPart = "title" | "value" | "owner" | "tags" | "due" | "status";

export interface KanbanCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Texto ou link do cartão. */
  title: ReactNode;
  /** Já no formato da tela: "R$ 18.400". */
  value?: ReactNode;
  owner?: string | KanbanCardOwner;
  tags?: (string | KanbanCardTag)[];
  /** Prazo, já em palavras: "Vence amanhã". */
  due?: string | KanbanCardNote;
  status?: string | KanbanCardNote;
  /** Uma classe para cada parte. */
  classNames?: Partial<Record<KanbanCardPart, string>>;
}

const icones: Partial<Record<KanbanCardTone, LucideIcon>> = { success: Check, warning: Clock, danger: TriangleAlert };
const objeto = <T extends { label: string }>(valor: string | T) => (typeof valor === "string" ? { label: valor } as T : valor);
const iniciais = (nome: string) => {
  const partes = nome.split(/\s+/).filter(p => /^\p{L}/u.test(p));
  return partes.length ? (partes[0]![0]! + (partes.length > 1 ? partes.at(-1)![0]! : "")).toUpperCase() : "";
};
const ESCURO = "#04121f";

function Nota({ nota, Icone, className }: { nota: string | KanbanCardNote; Icone?: LucideIcon; className?: string }) {
  const { label, tone = "neutral" } = objeto(nota), Desenho = icones[tone] ?? Icone;
  return <span className={juntar(styles.nota, className)} data-tone={tone}>{Desenho ? <Desenho {...traco} size={14} /> : null}<span>{label}</span></span>;
}

/** O conteúdo pronto de um cartão de negócio, para usar em `renderItem`. */
export const KanbanCard = forwardRef<HTMLDivElement, KanbanCardProps>(function KanbanCard({ title, value, owner, tags, due, status, classNames: c = {}, className, children, ...props }, ref) {
  const pessoa = typeof owner === "string" ? { name: owner } as KanbanCardOwner : owner, cor = pessoa?.color;
  return (
    <div {...props} ref={ref} className={juntar(styles.card, className)}>
      <div className={juntar(styles.titulo, c.title)}>{title}</div>
      {value === undefined || value === null ? null : <div className={juntar(styles.valor, c.value)}>{value}</div>}
      {tags?.length ? <ul role="list" className={juntar(styles.etiquetas, c.tags)}>{tags.map(objeto<KanbanCardTag>).map(t => <li key={t.label}>{t.color ? <i aria-hidden="true" style={{ background: t.color }} /> : null}{t.label}</li>)}</ul> : null}
      {pessoa || due || status ? (
        <div className={styles.linha}>
          {pessoa ? (
            <span role="img" aria-label={pessoa.name} title={pessoa.name} data-ai={pessoa.ai || undefined} className={juntar(styles.pessoa, c.owner)} style={cor ? { background: cor, color: contrastRatio(cor, ESCURO) >= contrastRatio(cor, "#ffffff") ? ESCURO : "#ffffff" } as CSSProperties : undefined}>
              <span aria-hidden="true">{pessoa.initials ?? iniciais(pessoa.name)}</span>
            </span>
          ) : null}
          {status ? <Nota nota={status} className={c.status} /> : null}
          {due ? <Nota nota={due} Icone={CalendarDays} className={c.due} /> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
});
