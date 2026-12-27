"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { comUnidade, marcas, solto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./bar-chart.module.css";

export interface BarChartDatum {
  key: string;
  label: string;
  /** O que vai embaixo da barra. Sem ele, nada: assim dá para nomear só algumas. */
  axisLabel?: string;
  value: number;
}
export interface BarChartProps {
  data: BarChartDatum[];
  label: string;
  /** De quando são os dados, como `Esta semana`. */
  period: string;
  unit?: string;
  averageLabel?: string;
  /** O nome do número grande enquanto uma barra é lida. */
  valueLabel?: string;
  /** O nome de cada barra, para o leitor de tela. */
  categoryLabel?: string;
  showAverage?: boolean;
  height?: number;
  formatValue?: (value: number) => string;
}

const MARGEM = 60;
const casasDe = (v: number) => (String(v).split(".")[1] ?? "").length;

export function BarChart({ data, label, period, unit = "", averageLabel = "Média diária", valueLabel = "Total", categoryLabel = "Dia", showAverage = true, height = 176, formatValue = solto }: BarChartProps) {
  const id = useId(), caixa = useRef<HTMLDivElement>(null), w = useLargura(caixa) || 480, n = data.length, fim = n - 1, [ativa, setAtiva] = useState<number | null>(null), i = ativa === null || !n ? null : Math.min(ativa, fim);
  // A média não promete mais casas que os próprios dados.
  const media = n ? Number((data.reduce((a, d) => a + d.value, 0) / n).toFixed(Math.min(6, Math.max(...data.map(d => casasDe(d.value)))))) : 0;
  const eixo = marcas(Math.min(0, ...data.map(d => d.value)), Math.max(0, ...data.map(d => d.value)), 3), de = eixo[0]!, ate = eixo.at(-1)!, temNomes = data.some(d => d.axisLabel);
  const y = (v: number) => 6 + ((ate - v) / (ate - de)) * (height - 12), folga = Math.max(MARGEM, showAverage ? 7 * `Média ${formatValue(media)}`.length + 8 : 0), dentro = Math.max(40, w - folga), vao = dentro / Math.max(1, n), grossa = Math.max(2, Math.min(28, vao * 0.62)), x = (k: number) => vao * (k + 0.5);
  const lida = i === null ? null : data[i]!, valor = lida ? lida.value : media, dizer = (v: number) => comUnidade(formatValue(v), unit), nomeDoValor = lida ? valueLabel : averageLabel;
  const maior = data.reduce<BarChartDatum | null>((a, d) => (!a || d.value > a.value ? d : a), null), menor = data.reduce<BarChartDatum | null>((a, d) => (!a || d.value < a.value ? d : a), null);
  const barra = (v: number, k: number) => {
    const a = y(0), b = y(v), r = Math.min(4, grossa / 2, Math.abs(a - b)), s = Math.sign(a - b) || 1, x0 = x(k) - grossa / 2, x1 = x0 + grossa;
    return `M${x0},${a}V${b + s * r}Q${x0},${b} ${x0 + r},${b}H${x1 - r}Q${x1},${b} ${x1},${b + s * r}V${a}Z`;
  };
  const teclar = (event: KeyboardEvent) => {
    const agora = i ?? fim, alvo = { ArrowRight: agora + 1, ArrowUp: agora + 1, ArrowLeft: agora - 1, ArrowDown: agora - 1, Home: 0, End: fim }[event.key];
    if (n && alvo !== undefined) { event.preventDefault(); setAtiva(Math.max(0, Math.min(fim, alvo))); } else if (event.key === "Escape") setAtiva(null);
  };
  const apontar = (event: PointerEvent) => { const px = event.clientX - event.currentTarget.getBoundingClientRect().left; setAtiva(n && px <= dentro + 8 ? Math.max(0, Math.min(fim, Math.floor(px / vao))) : null); };
  return (
    <figure aria-labelledby={id} className={css.raiz}>
      <figcaption id={id} className={leitor.srOnly}>{label}, {period}</figcaption>
      <div aria-hidden="true" className={styles.leitura}><span>{nomeDoValor}</span><p><Numero texto={formatValue(valor)} valor={valor} />{unit ? <small>{unit}</small> : null}</p><span>{lida ? lida.label : period}</span></div>
      <div ref={caixa} className={styles.quadro} style={{ height: height + (temNomes ? 24 : 8) }}>
        <svg role="img" width={w} height={height} aria-label={`${label}, ${period}. ${averageLabel} ${dizer(media)}.${maior && menor ? ` Maior: ${maior.label}, ${dizer(maior.value)}. Menor: ${menor.label}, ${dizer(menor.value)}.` : ""}`}>
          {eixo.map(v => <line key={v} x1={0} x2={dentro} y1={y(v)} y2={y(v)} className={v ? css.grade : css.base} />)}
          {data.map((d, k) => <path key={d.key} d={barra(d.value, k)} className={styles.barra} data-longe={(i !== null && k !== i) || undefined} />)}
          {showAverage && n ? <line x1={0} x2={dentro} y1={y(media)} y2={y(media)} className={styles.media} /> : null}
        </svg>
        <div aria-hidden="true">
          {eixo.map(v => <span key={v} className={css.marca} style={{ top: y(v), left: dentro + 10 }} data-longe={showAverage && n > 0 && Math.abs(y(v) - y(media)) < 14 ? "" : undefined}>{formatValue(v)}</span>)}
          {showAverage && n ? <span className={`${css.marca} ${styles.nomeDaMedia}`} style={{ top: y(media), left: dentro + 10 }}>Média {formatValue(media)}</span> : null}
          {temNomes ? data.map((d, k) => <span key={d.key} className={css.rotulo} data-ativa={k === i || undefined} style={{ top: height + 10, left: x(k) }}>{d.axisLabel}</span>) : null}
        </div>
        <div role="slider" tabIndex={0} aria-label={`${label}, explorar por ${categoryLabel.toLowerCase()}`} aria-orientation="horizontal" aria-valuemin={1} aria-valuemax={Math.max(1, n)} aria-valuenow={n ? (i ?? fim) + 1 : 1} aria-valuetext={n ? `${data[i ?? fim]!.label}: ${dizer(data[i ?? fim]!.value)}` : "Sem dados"}
          className={`${css.area} ${styles.toque}`} onKeyDown={teclar} onPointerMove={apontar} onPointerDown={apontar} onPointerLeave={() => setAtiva(null)} onPointerCancel={() => setAtiva(null)} onBlur={() => setAtiva(null)} />
      </div>
      <ParaLeitor titulo={`${label}, ${period}`} colunas={[categoryLabel, label]} linhas={data.map(d => [d.label, dizer(d.value)])} />
    </figure>
  );
}

export default BarChart;
