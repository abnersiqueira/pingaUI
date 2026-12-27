"use client";

import { ChartNoAxesColumn, Table2 } from "lucide-react";
import { forwardRef, memo, useImperativeHandle, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import type { DataStatus } from "../estados/dados";
import { useLargura } from "../ganchos/useLargura";
import { juntar, type Appearance } from "../pecas/aparencia";
import { traco } from "../pecas/icone";
import { Leitura } from "../pecas/Leitura";
import leitor from "../pecas/so-leitor.module.css";
import painel from "../pecas/painel.module.css";
import styles from "./moldura.module.css";

export interface ChartLabels { table: string; chart: string; loading: string; empty: string; error: string; retry: string }
export type ChartPart = "header" | "title" | "value" | "detail" | "actions" | "plot" | "legend" | "table";
const padrao: ChartLabels = {
  table: "Ver em tabela", chart: "Ver em gráfico", loading: "Carregando", empty: "Nada para mostrar neste período",
  error: "Não foi possível carregar os dados", retry: "Tentar de novo",
};

/** O que todo gráfico novo aceita. */
export interface ChartBaseProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "color" | "onChange"> {
  /** Título à vista, e nome do gráfico para o leitor de tela. */
  label: string;
  /** Altura da área do desenho, em px. */
  height?: number;
  status?: DataStatus;
  onRetry?: () => void;
  appearance?: Appearance;
  /** Cores das séries, em qualquer formato CSS. Sem elas, valem as do tema. */
  colors?: string[];
  /** No cabeçalho, à direita. */
  actions?: ReactNode;
  /** Mostra o botão que troca o desenho por uma tabela. Sem ele, a tabela continua disponível para o leitor de tela. */
  tableToggle?: boolean;
  labels?: Partial<ChartLabels>;
  /** Uma classe para cada parte. */
  classNames?: Partial<Record<ChartPart, string>>;
}

interface MolduraProps extends ChartBaseProps {
  /** A leitura do momento: a do ponto ativo ou, sem ele, a do todo. */
  valor: string;
  detalhe: string;
  tabela: { colunas: string[]; linhas: ReactNode[][] };
  /** Quantos pontos as setas percorrem. */
  total: number;
  ativo: number | null;
  aoMudar: (indice: number | null) => void;
  legenda?: { nome: string; cor: string }[];
  children: (largura: number, altura: number) => ReactNode;
}

/** À parte, para o ponteiro não refazer 2.000 linhas a cada ponto. Só ajuda se `linhas` for a mesma lista. */
const Linhas = memo(({ linhas }: { linhas: ReactNode[][] }) => <tbody>{linhas.map((linha, i) => <tr key={i}>{linha.map((v, k) => k ? <td key={k}>{v}</td> : <th key={k} scope="row">{v}</th>)}</tr>)}</tbody>);

/** Cabeçalho com a leitura, área medida, teclado, tabela e estados. A leitura fica no alto, e nada cobre o dado. */
export const Moldura = forwardRef<HTMLElement, MolduraProps>(function Moldura({
  label, height = 220, status = "ready", onRetry, appearance = "panel", colors: _cores, actions, tableToggle = true, labels, classNames: c = {},
  valor, detalhe, tabela, total, ativo, aoMudar, legenda, children, className, ...props
}, ref) {
  const t = { ...padrao, ...labels }, raiz = useRef<HTMLElement>(null), area = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => raiz.current!);
  const [emTabela, setEmTabela] = useState(false), [porTecla, setPorTecla] = useState(false);
  const pronto = status === "ready" || status === "refreshing", desenho = pronto && !emTabela;
  const largura = useLargura(area, desenho);

  const teclar = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !total) return;
    const alvo = { ArrowRight: ativo === null ? 0 : ativo + 1, ArrowLeft: ativo === null ? total - 1 : ativo - 1, Home: 0, End: total - 1 }[e.key];
    if (alvo !== undefined) { e.preventDefault(); setPorTecla(true); aoMudar(Math.max(0, Math.min(total - 1, alvo))); }
    else if (e.key === "Escape" && ativo !== null) { e.stopPropagation(); aoMudar(null); }
  };
  const Icone = emTabela ? ChartNoAxesColumn : Table2;
  const aviso = status === "loading" ? t.loading : status === "error" ? t.error : porTecla && ativo !== null ? `${valor}, ${detalhe}` : "";

  return (
    <section ref={raiz} aria-label={label} aria-busy={status === "loading" || status === "refreshing" || undefined} {...props} data-appearance={appearance} data-status={status} className={juntar(painel.painel, styles.moldura, className)}>
      <div className={juntar(styles.cabecalho, c.header)}>
        <div className={styles.textos}>
          <h3 className={juntar(styles.titulo, c.title)}>{label}</h3>
          <Leitura className={juntar(styles.valor, c.value)}>{pronto ? valor : "–"}</Leitura>
          <p className={juntar(styles.detalhe, c.detail)}>{pronto ? detalhe : " "}</p>
        </div>
        <div className={juntar(styles.acoes, c.actions)}>
          {actions}
          {tableToggle ? <button type="button" className={styles.troca} aria-label={emTabela ? t.chart : t.table} disabled={!pronto} onClick={() => { aoMudar(null); setEmTabela(!emTabela); }}><Icone {...traco} size={18} /></button> : null}
        </div>
      </div>
      {desenho ? (
        <div ref={area} role="group" aria-label={label} tabIndex={0} className={juntar(styles.area, c.plot)} style={{ minHeight: height }}
          onKeyDown={teclar} onBlur={() => { setPorTecla(false); aoMudar(null); }} onPointerLeave={() => aoMudar(null)}>
          {largura > 0 ? children(largura, height) : null}
        </div>
      ) : null}
      {!pronto ? (
        <div className={styles.vazio} style={{ minHeight: height }}>
          {status === "loading" ? <span className={styles.espera} aria-hidden="true" /> : <p>{status === "error" ? t.error : t.empty}</p>}
          {status === "error" && onRetry ? <button type="button" className={styles.repetir} onClick={onRetry}>{t.retry}</button> : null}
        </div>
      ) : null}
      {pronto && legenda?.length ? <ul className={juntar(styles.legenda, c.legend)}>{legenda.map(l => <li key={l.nome}><i style={{ background: l.cor }} />{l.nome}</li>)}</ul> : null}
      {pronto && (emTabela || !tableToggle) ? (
        <div className={emTabela ? juntar(styles.rolagem, c.table) : leitor.srOnly} style={emTabela ? { minHeight: height } : undefined} {...(emTabela ? { tabIndex: 0, role: "region", "aria-label": `${label}, ${t.table}` } : {})}>
          <table className={styles.tabela}>
            <caption className={leitor.srOnly}>{label}</caption>
            <thead><tr>{tabela.colunas.map(nome => <th key={nome} scope="col">{nome}</th>)}</tr></thead>
            <Linhas linhas={tabela.linhas} />
          </table>
        </div>
      ) : null}
      <span role="status" aria-live="polite" className={leitor.srOnly}>{aviso}</span>
    </section>
  );
});
