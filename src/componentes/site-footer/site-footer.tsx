"use client";

import { ArrowUpRight, Check } from "lucide-react";
import { forwardRef, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import { mensagemDaFalha } from "../../pecas/falha";
import { traco } from "../../pecas/icone";
import { Badge } from "../badge/badge";
import { Button } from "../button/Button";
import SegmentedControl from "../segmented-control/segmented-control";
import styles from "./site-footer.module.css";

export type SiteFooterVariant = "columns" | "minimal" | "logo";
export interface SiteFooterLink {
  label: string;
  /** Sem ele, é um botão que só chama `onNavigate`. */
  href?: string;
  /** Abre em outra aba, com uma seta para fora. */
  external?: boolean;
}
export interface SiteFooterColumn { title: string; links: SiteFooterLink[] }
export interface SiteFooterNewsletter {
  title?: string;
  description?: string;
  placeholder?: string;
  /** Recebe um endereço válido. Se a promessa falhar, o erro aparece. */
  onSubscribe?: (email: string) => void | Promise<void>;
}
export interface SiteFooterProps {
  /** `columns` põe a inscrição ao lado das colunas, `minimal` cabe em uma linha, `logo` termina com o nome bem grande. */
  variant?: SiteFooterVariant;
  brand?: { name: string; href?: string; mark?: ReactNode };
  /** Uma linha curta embaixo do nome. */
  tagline?: string;
  columns?: SiteFooterColumn[];
  /** Só em `minimal`. Sem eles, o primeiro de cada coluna e os legais. */
  links?: SiteFooterLink[];
  legal?: SiteFooterLink[];
  socials?: SiteFooterLink[];
  /** `null` tira a inscrição. */
  newsletter?: SiteFooterNewsletter | null;
  /** A situação do sistema. `null` tira. */
  status?: { label: string; tone?: "success" | "warning" | "danger"; href?: string } | null;
  year?: number;
  onNavigate?: (link: SiteFooterLink) => void;
  className?: string;
}

const l = (...nomes: string[]) => nomes.map(label => ({ label }));
export const siteFooterExampleColumns: SiteFooterColumn[] = [
  { title: "Produto", links: l("Componentes", "Blocos", "Temas", "Novidades") },
  { title: "Aprender", links: [...l("Documentação", "Exemplos", "Acessibilidade"), { label: "Kit de design", external: true }] },
  { title: "Projeto", links: l("Sobre", "Contribuir", "Roteiro", "Contato") },
];
const exampleLegal = l("Privacidade", "Termos", "Licença"), exampleSocials: SiteFooterLink[] = ["GitHub", "LinkedIn", "Instagram"].map(label => ({ label, external: true }));

function Endereco({ link, aoIr, children, className }: { link: SiteFooterLink; aoIr?: (link: SiteFooterLink) => void; children?: ReactNode; className?: string }) {
  const dentro = <>{children ?? link.label}{link.external ? <ArrowUpRight {...traco} size={14} /> : null}</>, comum = { className: juntar(styles.link, className), onClick: () => aoIr?.(link) };
  return link.href ? <PingaLink href={link.href} {...comum} {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}>{dentro}</PingaLink> : <button type="button" {...comum}>{dentro}</button>;
}

function Inscricao({ title = "Novidades do mês", description = "Um e-mail por mês. Saia quando quiser.", placeholder = "E-mail de trabalho", onSubscribe }: SiteFooterNewsletter) {
  const id = useId(), campo = useRef<HTMLInputElement>(null), [email, setEmail] = useState(""), [erro, setErro] = useState(""), [fase, setFase] = useState<"livre" | "enviando" | "feito">("livre");
  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    if (fase !== "livre") return;
    const endereco = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(endereco)) { setErro(endereco ? "Este e-mail não parece completo" : "Escreva seu e-mail"); campo.current?.focus(); return; }
    setErro("");
    setFase("enviando");
    try { await onSubscribe?.(endereco); setFase("feito"); } catch (falha) { setErro(mensagemDaFalha(falha, "Não foi possível inscrever. Tente de novo.")); setFase("livre"); }
  };
  return (
    <form className={styles.inscricao} noValidate aria-labelledby={`${id}-titulo`} onSubmit={enviar}>
      <h2 id={`${id}-titulo`}>{title}</h2>
      <div className={styles.campo} data-erro={erro ? "" : undefined}>
        <input ref={campo} type="email" inputMode="email" autoComplete="email" aria-label="E-mail" placeholder={placeholder} value={email} readOnly={fase !== "livre"} aria-invalid={erro ? true : undefined} aria-describedby={`${id}-aviso`} onChange={event => { setEmail(event.target.value); setErro(""); }} />
        <Button type="submit" size="sm" loading={fase === "enviando"} aria-disabled={fase === "feito" || undefined}>{fase === "feito" ? <><Check {...traco} size={16} />Inscrito</> : "Inscrever"}</Button>
      </div>
      <p id={`${id}-aviso`} aria-live="polite" data-tom={erro ? "erro" : fase === "feito" ? "feito" : undefined}>{erro || (fase === "feito" ? `Confirme em ${email.trim()}` : description)}</p>
    </form>
  );
}

export const SiteFooter = forwardRef<HTMLElement, SiteFooterProps>(function SiteFooter({ variant = "columns", brand = { name: "pingaUI" }, tagline = "Componentes React para telas de trabalho.", columns = siteFooterExampleColumns, links, legal = exampleLegal, socials = exampleSocials, newsletter = {}, status = { label: "Tudo funcionando", tone: "success" }, year = new Date().getFullYear(), onNavigate, className }, ref) {
  const lista = (itens: SiteFooterLink[], rotulo?: string) => itens.length ? <ul aria-label={rotulo}>{itens.map((link, i) => <li key={`${link.label}${i}`}><Endereco link={link} aoIr={onNavigate} /></li>)}</ul> : null;
  const marca = <Endereco link={{ label: brand.name, href: brand.href }} aoIr={onNavigate} className={styles.marca}>{brand.mark}{brand.name}</Endereco>;
  const situacao = status ? <Endereco link={{ label: status.label, href: status.href }} aoIr={onNavigate}><Badge tone={status.tone ?? "success"}>{status.label}</Badge></Endereco> : null;
  const minimo = variant === "minimal";
  return (
    <footer ref={ref} className={juntar(styles.raiz, className)} data-variant={variant}>
      <div className={styles.dentro}>
        <div className={styles.topo}>
          <div className={styles.casa}>{marca}{minimo ? null : <>{tagline ? <p>{tagline}</p> : null}{variant === "columns" && newsletter ? <Inscricao {...newsletter} /> : null}</>}</div>
          <nav aria-label="Rodapé" className={styles.colunas}>{minimo ? lista(links ?? [...columns.flatMap(c => c.links.slice(0, 1)), ...legal.slice(0, 2)]) : columns.map(c => <div key={c.title}><h2>{c.title}</h2>{lista(c.links)}</div>)}</nav>
        </div>
        <div className={styles.pe}>
          <span suppressHydrationWarning>© {year} {brand.name}{minimo && tagline ? `. ${tagline}` : ""}</span>
          {minimo ? null : lista(legal, "Documentos legais")}
          <div>{situacao}{lista(socials, "Redes sociais")}</div>
        </div>
      </div>
      {variant === "logo" ? <div className={styles.grande} aria-hidden="true">{brand.name}</div> : null}
    </footer>
  );
});

export function SiteFooterBlock({ variant: initial = "columns" }: { variant?: SiteFooterVariant }) {
  const [variant, setVariant] = useState(initial), [ido, setIdo] = useState("");
  return (
    <div className={styles.mostra}>
      <SegmentedControl label="Formato do rodapé" options={[{ value: "columns", label: "Colunas" }, { value: "minimal", label: "Mínimo" }, { value: "logo", label: "Logo" }]} value={variant} onValueChange={v => setVariant(v as SiteFooterVariant)} />
      <SiteFooter key={variant} variant={variant} onNavigate={link => setIdo(link.label)} />
      <p aria-live="polite">{ido ? `Você escolheu ${ido}` : ""}</p>
    </div>
  );
}

export default SiteFooterBlock;
