"use client";

import { forwardRef, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { numero } from "../../graficos/escala";
import { Moldura, type ChartBaseProps, type ChartLabels, type ChartPart } from "../../graficos/Moldura";
import leitor from "../../pecas/so-leitor.module.css";
import { juntar } from "../../pecas/aparencia";
import { faixa, medias, parcial, taxa, type Cohort, type Lugar } from "./calculo";
import styles from "./cohort-chart.module.css";
import { Curvas } from "./Curvas";
import { Grade } from "./Grade";

export type { Cohort };
export type CohortView = "grid" | "curves";
export type CohortPart = ChartPart | "views" | "cohort" | "cell" | "average";

export interface CohortCell {
  cohort: Cohort;
  cohortIndex: number;
  /** Períodos depois da entrada; 0 é o de entrada. */
  age: number;
  value: number | null;
  /** O valor sobre o tamanho da turma: 0,62 é 62%. `null` sem dado ou em turma vazia. */
  rate: number | null;
  /** A média das turmas nesta idade, na mesma medida de `rate`. */
  average: number | null;
  partial: boolean;
}

export interface CohortLabels extends ChartLabels {
  views: string; grid: string; curves: string;
  cohort: string; size: string; average: string;
  /** O que os números das colunas contam. */
  axis: string;
  partial: string; noData: string; oldest: string; newest: string;
  /** Nome de uma idade: "entrada", "mês 3". */
  age: (age: number) => string;
  /** "114 de 180". */
  of: (value: string, size: string) => string;
  /** Diferença para a média da mesma idade, em pontos; negativa abaixo dela. */
  comparison: (points: number) => string;
  /** "na média de 9 turmas". */
  among: (cohorts: number) => string;
  /** A posição entre as turmas na mesma idade: "2ª de 9 turmas". */
  rank: (position: number, cohorts: number) => string;
}

export interface CohortChartProps extends Omit<ChartBaseProps, "labels" | "classNames" | "onSelect"> {
  /** As turmas, da mais antiga à mais nova. */
  cohorts: Cohort[];
  /** O que as células mostram. A cor e a média são sempre a porcentagem, para turmas de tamanhos diferentes se compararem. */
  mode?: "percent" | "absolute";
  view?: CohortView;
  defaultView?: CohortView;
  onViewChange?: (view: CohortView) => void;
  /** Mostra os botões "Grade" e "Curvas". */
  viewToggle?: boolean;
  /** A escala, da cor mais fraca à mais forte: uma ou mais cores CSS. O texto da célula fica preto ou branco conforme a cor. */
  colors?: string[];
  /** Os extremos da escala: `[0, 1]` vai de 0% a 100%. Sem ele, valem o menor e o maior valor. */
  domain?: [min: number, max: number];
  /** A idade do resumo, quando nada está apontado. Sem ela, a maior a que ao menos metade das turmas chegou. */
  summaryAge?: number;
  /** A célula escolhida: fica marcada, e a leitura parada é a dela. */
  selected?: { cohort: number; age: number } | null;
  /** Clique, toque, Enter ou espaço em uma célula. */
  onCellSelect?: (cell: CohortCell) => void;
  /** Valores absolutos e tamanho da turma. */
  formatValue?: (value: number) => string;
  /** Porcentagens. Recebe 0,62 para 62%. */
  formatPercent?: (rate: number) => string;
  /** Troca o conteúdo da célula. */
  renderCell?: (cell: CohortCell) => ReactNode;
  labels?: Partial<CohortLabels>;
  classNames?: Partial<Record<CohortPart, string>>;
}

const inteiro = numero(), umaCasa = numero(1);
const porcentagem = (v: number) => `${inteiro(v * 100)}%`;
const turmasDe = (n: number) => `${n} ${n === 1 ? "turma" : "turmas"}`;
const padrao: Omit<CohortLabels, keyof ChartLabels> = {
  views: "Como ver", grid: "Grade", curves: "Curvas",
  cohort: "Turma", size: "Clientes", average: "Média",
  axis: "Meses desde a entrada", partial: "período em andamento", noData: "sem dado", oldest: "Mais antiga", newest: "Mais nova",
  age: n => n ? `mês ${n}` : "entrada",
  of: (valor, tamanho) => `${valor} de ${tamanho}`,
  comparison: p => {
    const d = Math.abs(p);
    if (d < 0.05) return "igual à média";
    const texto = d < 0.95 ? umaCasa(d) : inteiro(d);
    return `${texto} ${d < 1.5 ? "ponto" : "pontos"} ${p > 0 ? "acima" : "abaixo"} da média`;
  },
  among: n => `na média de ${turmasDe(n)}`,
  rank: (p, n) => `${p}ª de ${turmasDe(n)}`,
};
// O meio puxa para a cor de ação, para a escala não ser só a cor de destaque desbotada.
const doTema = ["color-mix(in oklab, var(--g-accent) 15%, var(--g-panel))", "color-mix(in oklab, color-mix(in oklab, var(--g-accent), var(--g-action) 70%) 62%, var(--g-panel))", "var(--g-accent)"];
const superficies = { panel: "var(--g-panel)", flat: "var(--g-surface)", none: "var(--g-bg)" };

/** Quanto ficou de cada turma de entrada, período a período. A leitura do cabeçalho compara cada célula com a média da mesma idade. */
export const CohortChart = forwardRef<HTMLElement, CohortChartProps>(function CohortChart({
  cohorts, mode = "percent", view, defaultView = "grid", onViewChange, viewToggle = true, colors, domain, summaryAge, selected, onCellSelect,
  formatValue = inteiro, formatPercent = porcentagem, renderCell, labels, classNames: c = {}, status, height = 260, tableToggle = true, appearance = "panel", actions, className, onKeyDown, ...props
}, ref) {
  const [interna, setInterna] = useState(defaultView), visao = view ?? interna;
  const [apontado, setApontado] = useState<Lugar | null>(null), [porTecla, setPorTecla] = useState(false);
  const absoluto = mode === "absolute", situacao = status ?? (cohorts.length ? "ready" : "empty");
  const t = useMemo(() => ({ ...padrao, ...labels }), [labels]);
  const media = useMemo(() => medias(cohorts), [cohorts]);
  const [min, max] = useMemo(() => domain ?? faixa(cohorts), [cohorts, domain?.[0], domain?.[1]]);
  const cores = useMemo(() => !colors?.length ? doTema : colors.length > 1 ? colors : [`color-mix(in oklab, ${colors[0]} 14%, var(--g-surface))`, colors[0]!], [colors]);

  const celula = (i: number, j: number): CohortCell => {
    const turma = cohorts[i]!;
    return { cohort: turma, cohortIndex: i, age: j, value: turma.values[j] ?? null, rate: taxa(turma, j), average: media[j]!.taxa, partial: parcial(turma, j) };
  };
  const idades = (i: number) => i < 0 ? media.length : cohorts[i]?.values.length ?? 0;
  const existe = (l: Lugar | null) => l && l.j >= 0 && l.j < idades(l.i) ? l : null;
  // Os dados podem mudar com uma célula apontada.
  const ativo = existe(apontado), escolhido = existe(selected ? { i: selected.cohort, j: selected.age } : null), lido = ativo ?? escolhido;

  const doGrupo = (j: number): [string, string] => media[j]?.taxa == null ? ["–", media[j] ? `${t.age(j)}, ${t.noData}` : ""] : [formatPercent(media[j].taxa), `${t.among(media[j].turmas)}, ${t.age(j)}`];
  const [valor, detalhe] = ((): [string, string] => {
    if (!lido) {
      const metade = cohorts.filter(x => x.size > 0).length / 2;
      return doGrupo(summaryAge ?? Math.max(0, media.findLastIndex(m => m.turmas > 0 && m.turmas >= metade)));
    }
    if (lido.i < 0) return doGrupo(lido.j);
    const { cohort, value, rate, average, partial } = celula(lido.i, lido.j), partes = [cohort.label, t.age(lido.j)];
    if (rate === null || value === null) return [absoluto && value !== null ? formatValue(value) : "–", [...partes, t.noData].join(", ")];
    if (absoluto || visao === "grid") partes.push(t.of(absoluto ? formatPercent(rate) : formatValue(value), formatValue(cohort.size)));
    if (partial) partes.push(t.partial);
    else {
      if (average !== null) partes.push(t.comparison((rate - average) * 100));
      if (visao === "curves") { const todas = cohorts.filter(x => !parcial(x, lido.j)).map(x => taxa(x, lido.j)).filter(v => v !== null); partes.push(t.rank(1 + todas.filter(v => v > rate).length, todas.length)); }
    }
    return [absoluto ? formatValue(value) : formatPercent(rate), partes.join(", ")];
  })();

  const escolher = (l: Lugar) => { if (l.i >= 0) onCellSelect?.(celula(l.i, l.j)); };
  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    const alvo = e.target as Element;
    // Só no desenho: na tabela, as setas rolam; em um botão, a tecla é dele.
    if (e.defaultPrevented || e.altKey || e.metaKey || !cohorts.length || !alvo.querySelector("[data-desenho]") && !alvo.closest("[data-desenho]") || alvo.closest("button, a, input")) return;
    const { i, j } = ativo ?? { i: 0, j: -1 }, ultima = cohorts.length - 1;
    const vertical = (d: 1 | -1): Lugar => {
      if (!ativo) return { i: 0, j: 0 };
      if (visao === "grid") {
        for (let k = i + d; k >= -1 && k <= ultima; k += d) if (j < idades(k)) return { i: k, j };
        return ativo;
      }
      // Nas curvas, para cima é reter mais.
      const ordem = cohorts.map((x, k) => ({ i: k, v: absoluto ? x.values[j] ?? null : taxa(x, j) })).filter(x => x.v !== null).sort((a, b) => b.v! - a.v! || a.i - b.i);
      return { i: (ordem[ordem.findIndex(x => x.i === i) + d] ?? ativo).i, j };
    };
    const ir: Lugar | undefined = ({
      ArrowRight: () => ({ i, j: Math.min(j + 1, idades(i) - 1) }), ArrowLeft: () => ({ i, j: Math.max(0, j - 1) }),
      ArrowDown: () => vertical(1), ArrowUp: () => vertical(-1),
      Home: () => ({ i: e.ctrlKey ? 0 : i, j: 0 }), End: () => { const k = e.ctrlKey ? ultima : i; return { i: k, j: idades(k) - 1 }; },
    } as Record<string, () => Lugar>)[e.key]?.();
    if (ir) { e.preventDefault(); setPorTecla(true); setApontado(existe(ir)); }
    else if (e.key === "Escape" && ativo) { e.stopPropagation(); setApontado(null); }
    else if ((e.key === "Enter" || e.key === " ") && ativo && onCellSelect) { e.preventDefault(); escolher(ativo); }
  };
  const apontar = (l: Lugar | null) => { setPorTecla(false); if (l?.i !== apontado?.i || l?.j !== apontado?.j) setApontado(l); };

  const tabela = {
    colunas: [t.cohort, t.size, ...media.map((_, j) => t.age(j))],
    // A Moldura só lê as linhas quando mostra a tabela.
    get linhas() {
      return [
        ...cohorts.map((x, i) => [x.label, formatValue(x.size), ...media.map((_, j) => {
          const { value, rate, partial } = celula(i, j);
          return value === null ? "" : `${rate === null ? "–" : formatPercent(rate)} (${formatValue(value)})${partial ? `, ${t.partial}` : ""}`;
        })]),
        [t.average, "", ...media.map(m => m.taxa === null ? "–" : formatPercent(m.taxa))],
      ];
    },
  };
  const comum = { cohorts, media, cores, min, max, absoluto, formatValue, formatPercent, t, classes: c, ativo, lido, escolhido, aoApontar: apontar, aoEscolher: escolher, clicavel: Boolean(onCellSelect) };

  return (
    <Moldura ref={ref} {...props} appearance={appearance} height={height} status={situacao} labels={labels} tableToggle={tableToggle} className={juntar(styles.raiz, className)} onKeyDown={teclar}
      classNames={{ ...c, detail: juntar(styles.detalhe, c.detail), table: juntar(styles.tabela, c.table) }}
      actions={<>
        {actions}
        {viewToggle ? <div role="group" aria-label={t.views} className={juntar(styles.visoes, c.views)}>
          {(["grid", "curves"] as const).map(v => <button key={v} type="button" aria-pressed={v === visao} onClick={() => { setApontado(null); setInterna(v); if (v !== visao) onViewChange?.(v); }}>{t[v]}</button>)}
        </div> : null}
      </>}
      valor={valor} detalhe={detalhe} tabela={tabela} total={0} ativo={null} aoMudar={() => { if (apontado) setApontado(null); }}>
      {largura => (
        <div data-desenho="">
          {/* Sem o botão da tabela, a Moldura já entrega uma ao leitor de tela: a grade seria repetida. */}
          {visao === "grid" ? <div aria-hidden={!tableToggle || undefined}><Grade {...comum} rotulo={props.label} superficie={superficies[appearance]} largura={largura} renderCell={renderCell} celula={celula} porTecla={porTecla} /></div> : <Curvas {...comum} largura={largura} altura={height} />}
          <span className={leitor.srOnly} aria-live="polite">{porTecla && ativo ? `${valor}, ${detalhe}` : ""}</span>
        </div>
      )}
    </Moldura>
  );
});
