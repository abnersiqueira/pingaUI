"use client";

import { BookOpen, CircleHelp, Plus, Scale, Wrench, type LucideIcon } from "lucide-react";
import { forwardRef, useId, useRef, useState } from "react";
import { useValor } from "../../ganchos/useValor";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import { acharTrecho } from "../../pecas/busca";
import { traco } from "../../pecas/icone";
import { Marca } from "../../pecas/Marca";
import { Realce } from "../../pecas/Realce";
import { andar } from "../../pecas/setas";
import { Vao } from "../../pecas/Vao";
import { Button } from "../button/Button";
import { SearchField } from "../search-field/search-field";
import SegmentedControl from "../segmented-control/segmented-control";
import styles from "./faq-section.module.css";

export type FaqSectionVariant = "accordion" | "columns" | "search";
export interface FaqItem {
  /** Sem ele, vale a pergunta. */
  id?: string;
  question: string;
  /** Texto simples: a busca também olha nele. */
  answer: string;
  /** O assunto, na versão `columns`. */
  category?: string;
}
export interface FaqSectionProps {
  /** `accordion` é uma lista só, `columns` separa por assunto, `search` filtra enquanto se escreve. */
  variant?: FaqSectionVariant;
  title?: string;
  description?: string;
  items?: FaqItem[];
  /** Mais de uma resposta aberta ao mesmo tempo. */
  multiple?: boolean;
  value?: string[];
  /** Sem ele, a primeira pergunta começa aberta. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  category?: string;
  onCategoryChange?: (category: string) => void;
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Um jeito de falar com alguém. `null` tira. */
  contact?: { label: string; description?: string; action?: string; href?: string; onClick?: () => void } | null;
  className?: string;
}

export const faqExampleItems: FaqItem[] = [
  { category: "Geral", question: "O que é o pingaUI?", answer: "Uma biblioteca de componentes React para telas de trabalho: tabelas, conversas, formulários e gráficos que já se entendem entre si." },
  { category: "Geral", question: "Dá para usar com o meu design system?", answer: "Dá. As cores, os cantos, a densidade e a letra vêm de variáveis. Troque as variáveis e a biblioteca inteira acompanha." },
  { category: "Geral", question: "E para quem prefere menos movimento?", answer: "Quem pede menos movimento no sistema vê as mudanças sem deslocamento, e nada deixa de funcionar." },
  { category: "Técnico", question: "Com o que ela funciona?", answer: "React 18.2 ou mais novo, com qualquer montador: Vite, Next.js ou o que você já usa. Os componentes rodam no navegador e também saem prontos do servidor." },
  { category: "Técnico", question: "Como instalo?", answer: "Instale o pacote, importe a folha de estilos uma vez e envolva o sistema com o tema." },
  { category: "Técnico", question: "Como chegam as atualizações?", answer: "Pelo pacote. Cada versão diz o que mudou e o que você precisa ajustar." },
  { category: "Licença", question: "Posso usar no projeto de um cliente?", answer: "Pode, em quantos projetos quiser, inclusive nos que você cobra." },
  { category: "Licença", question: "Preciso dar crédito?", answer: "Só manter o aviso da licença junto do código. Na tela, nada é preciso." },
];
const icones: Record<string, LucideIcon> = { Geral: BookOpen, Técnico: Wrench, Licença: Scale };

/** O pedaço da resposta em volta do que se procura. */
function pedaco(texto: string, quer: string) {
  const trecho = acharTrecho(texto, quer);
  if (!trecho) return "";
  let de = Math.max(0, trecho[0] - 32), ate = Math.min(texto.length, trecho[1] + 56);
  while (de > 0 && texto[de - 1] !== " ") de--;
  while (ate < texto.length && texto[ate] !== " ") ate++;
  return `${de ? "…" : ""}${texto.slice(de, ate)}${ate < texto.length ? "…" : ""}`;
}

export const FaqSection = forwardRef<HTMLElement, FaqSectionProps>(function FaqSection({ variant = "accordion", title = "Perguntas frequentes", description = "Instalação, personalização e licença.", items = faqExampleItems, multiple = false, value, defaultValue, onValueChange, category, onCategoryChange, query, onQueryChange, contact = { label: "Ainda tem dúvida?", description: "A equipe responde em até um dia.", action: "Fale conosco" }, className }, ref) {
  const id = useId(), idDe = (f: FaqItem) => f.id ?? f.question, assuntos = [...new Set(items.map(f => f.category ?? "Geral"))], marca = useRef<DOMRect | null>(null), lista = useRef<HTMLUListElement>(null);
  const [abertas, mudar] = useValor(value, defaultValue ?? items.slice(0, 1).map(idDe), onValueChange), [assunto, mudarAssunto] = useValor(category, assuntos[0] ?? "", onCategoryChange), [busca, mudarBusca] = useValor(query, "", onQueryChange);
  const quer = variant === "search" ? busca.trim() : "", visiveis = items.filter(f => (variant !== "columns" || (f.category ?? "Geral") === assunto) && (!quer || acharTrecho(f.question, quer) || acharTrecho(f.answer, quer)));
  const alternar = (chave: string) => mudar(abertas.includes(chave) ? abertas.filter(a => a !== chave) : multiple ? [...abertas, chave] : [chave]);
  const buscaRef = useRef<HTMLInputElement>(null);

  const ajuda = contact ? (
    <div className={styles.ajuda}>
      <p><strong>{contact.label}</strong>{contact.description ? <span>{contact.description}</span> : null}</p>
      {contact.href ? <Button asChild size="sm" variant="secondary"><PingaLink href={contact.href} onClick={contact.onClick}>{contact.action ?? "Fale conosco"}</PingaLink></Button> : <Button size="sm" variant="secondary" onClick={contact.onClick}>{contact.action ?? "Fale conosco"}</Button>}
    </div>
  ) : null;
  const perguntas = (
    <ul ref={lista} className={styles.lista}>
      {visiveis.map(f => {
        const chave = idDe(f), aberta = abertas.includes(chave), Icone = icones[f.category ?? ""] ?? CircleHelp, previa = quer && !aberta && !acharTrecho(f.question, quer) ? pedaco(f.answer, quer) : "", base = `${id}-${items.indexOf(f)}`;
        return (
          <li key={chave} data-aberta={aberta || undefined}>
            <h3><button type="button" id={`${base}-p`} aria-expanded={aberta} aria-controls={aberta ? `${base}-r` : undefined} onClick={() => alternar(chave)} onKeyDown={event => { if (/^(Arrow(Up|Down)|Home|End)$/.test(event.key)) andar(event, lista.current!.querySelectorAll<HTMLElement>("h3 > button")); }}><Icone {...traco} size={18} /><span>{quer ? <Realce texto={f.question} quer={quer} /> : f.question}</span><Plus {...traco} size={18} className={styles.sinal} /></button></h3>
            {previa ? <p className={styles.previa}><Realce texto={previa} quer={quer} /></p> : null}
            <Vao open={aberta}><div id={`${base}-r`} role="region" aria-labelledby={`${base}-p`} className={styles.resposta}><p>{quer ? <Realce texto={f.answer} quer={quer} /> : f.answer}</p></div></Vao>
          </li>
        );
      })}
    </ul>
  );
  const topo = <header className={styles.topo}><h2 id={`${id}-titulo`}>{title}</h2>{description ? <p>{description}</p> : null}</header>;
  return (
    <section ref={ref} className={juntar(styles.raiz, className)} data-variant={variant} aria-labelledby={`${id}-titulo`}>
      <div className={styles.dentro}>
        {variant === "columns" ? (
          <>
            <div className={styles.lado}>
              {topo}
              <div role="group" aria-label="Assuntos das perguntas" className={styles.assuntos} onKeyDown={event => { const novo = andar(event, event.currentTarget.querySelectorAll("button")); if (novo) novo.click(); }}>
                {assuntos.map(a => <button key={a} type="button" aria-pressed={a === assunto} tabIndex={a === assunto ? 0 : -1} onClick={() => { if (a !== assunto) mudarAssunto(a); }}>{a === assunto ? <Marca lugar={marca} className={styles.marcada} /> : null}<span>{a}</span><small>{items.filter(f => (f.category ?? "Geral") === a).length}</small></button>)}
              </div>
              {ajuda}
            </div>
            <div key={assunto} className={styles.troca}>{perguntas}</div>
          </>
        ) : (
          <>
            {topo}
            {variant === "search" ? (
              <div className={styles.busca}>
                <SearchField ref={buscaRef} label="Buscar perguntas" placeholder="Tente instalar, licença ou movimento" value={busca} onValueChange={mudarBusca} />
                <p role="status">{quer ? (visiveis.length === 1 ? "1 resposta" : `${visiveis.length} respostas`) : items.length === 1 ? "1 pergunta" : `${items.length} perguntas`}</p>
              </div>
            ) : null}
            {visiveis.length ? perguntas : <div className={styles.nada}><p>Nenhuma resposta menciona “{quer}”.</p><Button size="sm" variant="secondary" onClick={() => { mudarBusca(""); buscaRef.current?.focus(); }}>Limpar busca</Button></div>}
            {ajuda}
          </>
        )}
      </div>
    </section>
  );
});

export function FaqSectionBlock({ variant: initial = "accordion" }: { variant?: FaqSectionVariant }) {
  const [variant, setVariant] = useState(initial);
  return (
    <div className={styles.mostra}>
      <SegmentedControl label="Formato das perguntas" options={[{ value: "accordion", label: "Sanfona" }, { value: "columns", label: "Duas colunas" }, { value: "search", label: "Com busca" }]} value={variant} onValueChange={v => setVariant(v as FaqSectionVariant)} />
      <FaqSection key={variant} variant={variant} />
    </div>
  );
}

export default FaqSectionBlock;
