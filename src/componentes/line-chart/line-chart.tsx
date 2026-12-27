"use client";

import { forwardRef, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { useValor } from "../../ganchos/useValor";
import { Dica, dica } from "../../graficos/Dica";
import { caminho, comUnidade, larguraDe, maisPerto, marcas, resumido, solto, type Ponto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { Legenda } from "../../graficos/Legenda";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import styles from "./line-chart.module.css";

export interface LineChartSeries {
  key: string;
  label: string;
  /** Sem ela, a primeira linha leva a cor do tema, e as outras, tons de cinza. */
  color?: string;
  dashed?: boolean;
  /** Pinta embaixo da linha. Sem ela, só na primeira. */
  area?: boolean;
}
export interface LineChartDatum {
  key: string;
  label: string;
  /** O que vai embaixo do gráfico. Sem ele, nada: assim dá para nomear só alguns pontos. */
  axisLabel?: string;
  /** Um valor para a `key` de cada série. Sem valor, a linha se interrompe. */
  values: Record<string, number | undefined>;
}
export interface LineChartProps {
  data: LineChartDatum[];
  series: LineChartSeries[];
  label: string;
  unit?: string;
  height?: number;
  formatValue?: (value: number, series: LineChartSeries) => string;
  /** Os números da margem. */
  formatTick?: (value: number) => string;
  hiddenSeries?: string[];
  defaultHiddenSeries?: string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  onActiveChange?: (index: number | null, datum: LineChartDatum | null) => void;
  loading?: boolean;
  emptyLabel?: string;
  /** Sem ela, aparece com duas séries ou mais. */
  legend?: boolean;
  /** O nome da primeira coluna, para o leitor de tela. */
  categoryLabel?: string;
  curve?: "smooth" | "linear";
  ref?: Ref<HTMLElement>;
  className?: string;
}

const cinza = (parte: number) => `color-mix(in oklab, var(--g-text) ${parte}%, var(--g-surface))`;

export const LineChart = forwardRef<HTMLElement, Omit<LineChartProps, "ref">>(function LineChart({ data, series, label, unit = "", height = 220, formatValue, formatTick = resumido, hiddenSeries, defaultHiddenSeries = [], onHiddenSeriesChange, onActiveChange, loading = false, emptyLabel = "Sem dados neste período", legend = series.length > 1, categoryLabel = "Data", curve = "smooth", className }, ref) {
  const caixa = useRef<HTMLDivElement>(null), w = useLargura(caixa) || 480, n = data.length, fim = n - 1, [ocultas, mudarOcultas] = useValor(hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange), [ativo, setAtivo] = useState<number | null>(null);
  const vistas = series.filter(s => !ocultas.includes(s.key)), valorDe = (d: LineChartDatum, s: LineChartSeries) => { const v = d.values[s.key]; return v !== undefined && v !== null && Number.isFinite(v) ? v : undefined; }, valores = vistas.flatMap(s => data.flatMap(d => valorDe(d, s) ?? [])), tem = !loading && valores.length > 0;
  const eixo = tem ? marcas(Math.min(0, ...valores), Math.max(0, ...valores), 3) : [0, 25, 50, 75, 100], de = eixo[0]!, ate = eixo.at(-1)!, margem = Math.max(40, ...eixo.map(v => larguraDe(formatTick(v)) + 14)), dentro = Math.max(40, w - margem), temNomes = data.some(d => d.axisLabel);
  const x = (i: number) => (fim > 0 ? (i / fim) * dentro : dentro / 2), y = (v: number) => 4 + ((ate - v) / (ate - de)) * (height - 8), i = ativo === null || !tem ? null : Math.min(ativo, fim), dia = i === null ? null : data[i]!;
  const cor = (s: LineChartSeries) => s.color ?? (s === series[0] ? "var(--pinga-series-1)" : cinza(s === series[1] ? 58 : 40)), dizer = (v: number | undefined, s: LineChartSeries) => (v === undefined ? "Sem dado" : comUnidade(formatValue ? formatValue(v, s) : solto(v), unit));
  const leitura = (d: LineChartDatum) => `${d.label}: ${vistas.map(s => `${s.label} ${dizer(valorDe(d, s), s)}`).join(", ")}`;

  const mudar = (novo: number | null) => { if (novo === ativo) return; setAtivo(novo); onActiveChange?.(novo, novo === null ? null : data[novo]!); };
  const teclar = (event: KeyboardEvent) => {
    const agora = i ?? fim, alvo = { ArrowRight: agora + 1, ArrowUp: agora + 1, ArrowLeft: agora - 1, ArrowDown: agora - 1, Home: 0, End: fim }[event.key];
    if (alvo !== undefined) { event.preventDefault(); mudar(Math.max(0, Math.min(fim, alvo))); } else if (event.key === "Escape" && ativo !== null) { event.stopPropagation(); mudar(null); }
  };
  const apontar = (event: PointerEvent) => mudar(maisPerto(event.clientX - caixa.current!.getBoundingClientRect().left, n, 0, dentro));
  /** Um pedaço por trecho seguido de valores. */
  const trechos = (s: LineChartSeries) => data.reduce<Ponto[][]>((l, d, k) => { const v = valorDe(d, s); if (v === undefined) l.push([]); else l.at(-1)!.push([x(k), y(v)]); return l; }, [[]]).filter(t => t.length);
  return (
    <figure ref={ref} aria-label={label} aria-busy={loading || undefined} className={juntar(css.raiz, className)}>
      {legend && series.length ? <Legenda rotulo={`Séries de ${label}`} itens={series.map(s => ({ key: s.key, label: s.label, cor: cor(s), linha: s.dashed ? "tracejada" : "" }))} ocultas={ocultas} aoMudar={mudarOcultas} /> : null}
      <div ref={caixa} role="slider" aria-label={`${label}, explorar por ${categoryLabel.toLowerCase()}`} aria-orientation="horizontal" aria-valuemin={1} aria-valuemax={Math.max(1, n)} aria-valuenow={n ? (i ?? fim) + 1 : 1} aria-valuetext={!tem ? (loading ? "Carregando" : emptyLabel) : dia ? leitura(dia) : `${vistas.length} de ${series.length} ${series.length === 1 ? "série visível" : "séries visíveis"}`}
        tabIndex={tem ? 0 : -1} aria-disabled={tem ? undefined : true} className={css.area} style={{ height: height + (temNomes ? 24 : 8) }} onKeyDown={tem ? teclar : undefined} onPointerMove={tem ? apontar : undefined} onPointerDown={tem ? apontar : undefined} onPointerLeave={() => mudar(null)} onPointerCancel={() => mudar(null)} onBlur={() => mudar(null)}
        onFocus={event => { if (tem && event.target.matches(":focus-visible")) mudar(fim); }}>
        <svg width={w} height={height} aria-hidden="true">
          {eixo.map(v => <line key={v} x1={0} x2={dentro} y1={y(v)} y2={y(v)} className={v ? css.grade : css.base} />)}
          {tem ? [...vistas].reverse().map(s => (
            <g key={s.key} className={styles.serie} style={{ "--_cor": cor(s) } as CSSProperties}>
              {trechos(s).map((t, k) => {
                const linha = caminho(t, curve === "linear"), chao = y(Math.max(de, Math.min(0, ate)));
                return <g key={k}>{(s.area ?? s === series[0]) && t.length > 1 ? <path d={`${linha}L${t.at(-1)![0]},${chao}L${t[0]![0]},${chao}Z`} className={styles.fundo} /> : null}{t.length > 1 ? <path d={linha} className={styles.linha} strokeDasharray={s.dashed ? "5 4" : undefined} /> : <circle cx={t[0]![0]} cy={t[0]![1]} r={2.5} className={styles.ponto} />}</g>;
              })}
            </g>
          )) : null}
          {dia ? <><line x1={x(i!)} x2={x(i!)} y1={0} y2={height} className={css.guia} />{vistas.map(s => { const v = valorDe(dia, s); return v === undefined ? null : <circle key={s.key} cx={x(i!)} cy={y(v)} r={4} className={styles.ponto} data-lido="" style={{ "--_cor": cor(s) } as CSSProperties} />; })}</> : null}
        </svg>
        <div aria-hidden="true">
          {eixo.map(v => <span key={v} className={css.marca} style={{ top: y(v), left: dentro + 10 }}>{formatTick(v)}</span>)}
          {temNomes ? data.map((d, k) => <span key={d.key} className={css.rotulo} data-beira={k === 0 ? "inicio" : k === fim ? "fim" : undefined} style={{ top: height + 10, left: x(k) }}>{d.axisLabel}</span>) : null}
        </div>
        {loading ? <span className={styles.espera} aria-hidden="true" style={{ top: height / 4, height: height / 2, right: margem }} /> : tem ? null : <p className={css.vazio}>{emptyLabel}</p>}
        <Dica em={dia ? { x: x(i!), y: height / 2 } : null}>{dia ? <><p className={dica.nota}>{dia.label}</p>{vistas.map(s => <p key={s.key} className={dica.linha}><i data-linha="" style={{ "--_cor": cor(s) } as CSSProperties} /><span className={dica.nome}>{s.label}</span><span className={dica.valor}>{dizer(valorDe(dia, s), s)}</span></p>)}</> : null}</Dica>
      </div>
      <ParaLeitor titulo={label} resumo={tem ? `${label}, ${data[0]!.label} a ${data[fim]!.label}. ${vistas.map(s => `${s.label}, último valor ${dizer(data.map(d => valorDe(d, s)).findLast(v => v !== undefined), s)}.`).join(" ")}` : loading ? undefined : `${label}. ${emptyLabel}.`} colunas={[categoryLabel, ...series.map(s => s.label)]} linhas={loading ? [] : data.map(d => [d.label, ...series.map(s => dizer(valorDe(d, s), s))])} aviso={loading ? "Carregando" : ""} />
    </figure>
  );
});

export default LineChart;
