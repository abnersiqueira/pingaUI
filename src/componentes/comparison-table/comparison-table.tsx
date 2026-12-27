"use client";

import { Check, Minus, X } from "lucide-react";
import { useId, useRef, useState, type CSSProperties } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import { sentinela, useGrudar } from "../../pecas/grudar";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import { useVidro } from "../../pecas/vidro";
import { Button } from "../button/Button";
import SegmentedControl from "../segmented-control/segmented-control";
import { Switch } from "../switch/switch";
import styles from "./comparison-table.module.css";
import { comparisonColumns, comparisonSections, type ComparisonColumn, type ComparisonSection, type ComparisonValue } from "./exemplo";

export type { ComparisonColumn, ComparisonRow, ComparisonSection, ComparisonValue } from "./exemplo";
export interface ComparisonTableProps {
  title?: string;
  description?: string;
  columns?: ComparisonColumn[];
  sections?: ComparisonSection[];
  /** Esconde as linhas em que todas as colunas à vista dizem o mesmo. */
  differencesOnly?: boolean;
  defaultDifferencesOnly?: boolean;
  onDifferencesOnlyChange?: (value: boolean) => void;
  /** Quando a tabela está estreita, a coluna que aparece ao lado da sua. */
  compareWith?: string;
  onCompareWithChange?: (id: string) => void;
  /** O botão no fim da sua coluna. */
  cta?: { label: string; href?: string; onClick?: () => void; doneLabel?: string };
  /** A altura do que fica preso no alto da página, em px. */
  stickyTop?: number;
  /** Com ela, a tabela rola por dentro. */
  maxHeight?: number | string;
  /** Abaixo desta largura, em px, só duas colunas aparecem. */
  stackBelow?: number;
  className?: string;
}

const abrir = (v: ComparisonValue | undefined) => (typeof v === "object" ? v : { value: v ?? false, note: undefined });
const nomes = { true: "Incluído", false: "Não incluído", partial: "Parcial" };
function Valor({ valor }: { valor: ComparisonValue | undefined }) {
  const { value, note } = abrir(valor);
  if (typeof value === "string" && value !== "partial") return <span className={styles.valor}>{value}{note ? <small>{note}</small> : null}</span>;
  const Icone = value === true ? Check : value === "partial" ? Minus : X;
  return <span className={styles.valor} data-tem={String(value)}><Icone {...traco} size={16} /><span className={leitor.srOnly}>{nomes[String(value) as keyof typeof nomes]}</span>{note ? <small>{note}</small> : null}</span>;
}

export function ComparisonTable({ title = "Como o pingaUI se compara", description = "Recursos e preço por mês, lado a lado.", columns = comparisonColumns, sections = comparisonSections, differencesOnly, defaultDifferencesOnly = false, onDifferencesOnlyChange, compareWith, onCompareWithChange, cta, stickyTop = 0, maxHeight, stackBelow = 640, className }: ComparisonTableProps) {
  const id = useId(), raiz = useRef<HTMLElement>(null), cabeca = useRef<HTMLDivElement>(null), marca = useRef<HTMLDivElement>(null), vidro = useVidro();
  const minha = columns.find(c => c.highlight) ?? columns[0], outras = columns.filter(c => c !== minha);
  const [diferentes, mudarDiferentes] = useValor(differencesOnly, defaultDifferencesOnly, onDifferencesOnlyChange), [com, mudarCom] = useValor(compareWith, outras[0]?.id ?? "", onCompareWithChange), [estreita, setEstreita] = useState(false), [feito, setFeito] = useState(false);
  useIsoLayoutEffect(() => {
    const el = raiz.current!, medir = () => setEstreita(el.clientWidth > 0 && el.clientWidth < stackBelow);
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const olho = new ResizeObserver(medir);
    olho.observe(el);
    return () => olho.disconnect();
  }, [stackBelow]);
  useGrudar(cabeca, marca, "top", { avisar: false, chave: `${estreita} ${maxHeight} ${stickyTop}` });

  const par = outras.find(c => c.id === com) ?? outras[0], vistas = estreita ? columns.filter(c => c === minha || c === par) : columns;
  const iguais = (values: Record<string, ComparisonValue>) => new Set(vistas.map(c => JSON.stringify(abrir(values[c.id])))).size <= 1;
  const partes = sections.map(s => ({ ...s, rows: diferentes ? s.rows.filter(r => !iguais(r.values)) : s.rows })).filter(s => s.rows.length);
  const celula = (c: ComparisonColumn) => ({ key: c.id, "data-minha": c === minha ? "" : undefined });
  return (
    <section ref={raiz} className={juntar(styles.raiz, className)} aria-labelledby={`${id}-titulo`} style={{ "--_colunas": vistas.length, "--_alto": `${stickyTop}px` } as CSSProperties}>
      <header className={styles.topo}>
        <div><h2 id={`${id}-titulo`}>{title}</h2>{description ? <p>{description}</p> : null}</div>
        <label>Só diferenças<Switch aria-label="Só diferenças" checked={diferentes} onCheckedChange={mudarDiferentes} /></label>
      </header>
      {estreita && outras.length > 1 ? <SegmentedControl fullWidth label={`Comparar ${minha?.name ?? ""} com`} options={outras.map(c => ({ value: c.id, label: c.name }))} value={par!.id} onValueChange={mudarCom} /> : null}
      <div role="region" aria-label={title} className={styles.caixa} data-rola={maxHeight === undefined ? undefined : ""} tabIndex={maxHeight === undefined ? undefined : 0} style={{ maxHeight }}>
        <div role="table" aria-label={title}>
          <div ref={marca} {...sentinela("top")} />
          <div ref={cabeca} role="rowgroup" className={juntar(vidro.barra, styles.cabeca)} data-depth={vidro.atributos["data-depth"]} data-livre="">
            <div role="row" className={styles.linha}><div role="columnheader"><span className={leitor.srOnly}>Recurso</span></div>{vistas.map(c => <div {...celula(c)} role="columnheader"><strong>{c.name}</strong>{c.caption ? <small>{c.caption}</small> : null}</div>)}</div>
          </div>
          {partes.map(s => (
            <div key={s.id} role="rowgroup">
              <div role="row" className={`${styles.linha} ${styles.assunto}`}><div role="rowheader">{s.title}</div>{vistas.map(c => <div {...celula(c)} role="cell" />)}</div>
              {s.rows.map(r => <div key={r.id} role="row" className={styles.linha}><div role="rowheader"><span>{r.feature}</span>{r.hint ? <small>{r.hint}</small> : null}</div>{vistas.map(c => <div {...celula(c)} role="cell"><Valor valor={r.values[c.id]} /></div>)}</div>)}
            </div>
          ))}
          {partes.length ? null : <div role="row" className={styles.nada}><div role="cell">Nenhuma diferença entre as colunas à vista.</div></div>}
          {cta ? <div role="rowgroup"><div role="row" className={`${styles.linha} ${styles.fim}`}><div role="cell" />{vistas.map(c => <div {...celula(c)} role="cell">{c !== minha ? null : cta.href ? <Button asChild size="sm"><PingaLink href={cta.href} onClick={cta.onClick}>{cta.label}</PingaLink></Button> : <Button size="sm" onClick={() => { cta.onClick?.(); if (cta.doneLabel) setFeito(true); }}><Troca chave={String(feito)}>{feito ? cta.doneLabel : cta.label}</Troca></Button>}</div>)}</div></div> : null}
        </div>
      </div>
      <ul className={styles.legenda} aria-hidden="true">{([["true", "Incluído", Check], ["partial", "Parcial", Minus], ["false", "Não incluído", X]] as const).map(([k, nome, Icone]) => <li key={k} data-tem={k}><Icone {...traco} size={14} />{nome}</li>)}</ul>
      <p className={leitor.srOnly} role="status">{diferentes ? "Mostrando só as linhas diferentes" : ""}</p>
    </section>
  );
}

export function ComparisonTableBlock() {
  return <ComparisonTable maxHeight={460} cta={{ label: "Testar grátis", doneLabel: "Tudo certo" }} />;
}

export default ComparisonTableBlock;
