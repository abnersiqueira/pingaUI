"use client";

import { forwardRef, useMemo, useState } from "react";
import { corDaSerie, numero } from "../../graficos/escala";
import { Moldura, type ChartBaseProps, type ChartLabels } from "../../graficos/Moldura";
import { formatoDaData, type ForecastPlace } from "./datas";
import { Desenho } from "./Desenho";
import { preparar, type ForecastPoint } from "./geometria";

export type { ForecastPlace } from "./datas";
export type { ForecastPoint, ForecastRange } from "./geometria";

export interface ForecastChartLabels extends ChartLabels {
  period: string; actual: string; forecast: string; range: string; target: string; previous: string;
  /** A frase do período realizado. `change` já vem escrita, como "+7,4%", ou `null` quando não há com o que comparar. */
  actualAt: (date: string, change: string | null, before: string) => string;
  /** A frase da previsão, com as faixas já escritas. */
  forecastAt: (date: string, ranges: { label: string; low: string; high: string }[]) => string;
  emptyAt: (date: string) => string;
  between: (low: string, high: string) => string;
}

export interface ForecastChartProps extends Omit<ChartBaseProps, "labels"> {
  /** Um ponto por período, na ordem. Mande todos os períodos desde o início, mesmo antes de a previsão chegar. */
  data: ForecastPoint[];
  /** Meta igual em todos os períodos. Para uma por período, use `target` em cada ponto. */
  target?: number;
  /** A `date` do ponto em destaque. Sem ela, o último realizado. */
  today?: string;
  /** Nome de cada faixa, como `["50%", "90%"]`. */
  rangeLabels?: string[];
  /** `smooth` nunca passa do maior nem do menor valor. */
  curve?: "smooth" | "linear";
  showRanges?: boolean;
  showGrid?: boolean;
  /** Leva o eixo até o zero. Sem ela, o eixo acompanha os dados. */
  includeZero?: boolean;
  /** Por padrão, aparece quando há meta ou período anterior. */
  legend?: boolean;
  formatValue?: (value: number, place: ForecastPlace) => string;
  formatDate?: (date: string, place: ForecastPlace) => string;
  labels?: Partial<ForecastChartLabels>;
  /** Realizado e faixa, previsão, meta e período anterior. */
  colors?: string[];
}

const textos = {
  period: "Período", actual: "Realizado", forecast: "Previsão", range: "Faixa", target: "Meta", previous: "Período anterior",
  actualAt: (data, variacao, antes) => `Em ${data}${variacao ? `, ${variacao} sobre ${antes}` : ""}`,
  forecastAt: (data, faixas) => `Previsão para ${data}${faixas.map(f => `, ${f.label ? `${f.label} ` : ""}entre ${f.low} e ${f.high}`).join("")}`,
  emptyAt: data => `Sem dado em ${data}`, between: (de, ate) => `${de} a ${ate}`,
} satisfies Partial<ForecastChartLabels>;

const cheio = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }), curto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumSignificantDigits: 3 }), umaCasa = numero(1);
const valorPadrao = (v: number, onde: ForecastPlace) => (onde === "axis" ? curto : cheio).format(v).replace("-", "−");

/** Como a linha aparece na legenda: cheia, pontilhada ou tracejada, como no desenho. */
const cheia = (cor: string) => `linear-gradient(${cor} 0 0) 50% / 100% 3px no-repeat`;
const pontilhada = (cor: string) => `radial-gradient(circle, ${cor} 1.4px, transparent 1.9px) 0 50% / 5px 5px repeat-x`;
const tracejada = (cor: string) => `linear-gradient(90deg, ${cor} 40%, transparent 0 60%, ${cor} 0) 50% / 100% 3px no-repeat`;

/** O que aconteceu, o que se espera e quanto isso pode variar. */
export const ForecastChart = forwardRef<HTMLElement, ForecastChartProps>(function ForecastChart({
  data, target, today, rangeLabels, curve = "smooth", showRanges = true, showGrid = true, includeZero = false, legend, formatValue = valorPadrao, formatDate, labels, colors, status = "ready", ...props
}, ref) {
  const [foco, setFoco] = useState<number | null>(null), t = { ...textos, ...labels };
  const serie = useMemo(() => preparar(data, target), [data, target]), datas = useMemo(() => data.map(p => p.date), [data]);
  const dataEm = useMemo(() => formatDate ?? formatoDaData(datas), [datas, formatDate]);
  const { total, real, previsto, meta, anterior, faixas, ultimo, temReal, temPrevisto, temMeta, temAnterior } = serie;
  const marcado = today ? datas.indexOf(today) : -1, hoje = Math.max(0, marcado >= 0 ? marcado : temReal ? ultimo : previsto.findIndex(v => v !== null));
  const ativo = foco !== null && foco < total ? foco : null, nada = !temReal && !temPrevisto;
  const valor = (v: number) => formatValue(v, "reading"), nomeDaFaixa = (k: number) => rangeLabels?.[k] ?? (faixas.length > 1 ? `${t.range} ${k + 1}` : "");

  const ler = (i: number): [valor: string, detalhe: string] => {
    if (!total) return ["–", " "];
    const v = real[i]!, p = previsto[i]!, antes = real[i - 1], lido = v ?? p, quando = dataEm(datas[i]!, "reading");
    // Sobre zero ou valor negativo, a porcentagem não diz nada.
    const variacao = v !== null && antes && antes > 0 ? Math.round((v / antes - 1) * 1000) / 10 || 0 : null;
    const frase = v !== null ? t.actualAt(quando, variacao === null ? null : `${variacao < 0 ? "" : "+"}${umaCasa(variacao)}%`, i ? dataEm(datas[i - 1]!, "axis") : "")
      : p !== null ? t.forecastAt(quando, faixas.flatMap((f, k) => (f[i] ? [{ label: nomeDaFaixa(k), low: valor(f[i]![0]), high: valor(f[i]![1]) }] : [])))
        : t.emptyAt(quando);
    const extras = ([[t.forecast, v === null ? null : p], [t.target, meta[i]!], [t.previous, anterior[i]!]] as const).filter(e => e[1] !== null);
    return [lido === null ? "–" : valor(lido), [frase, ...extras.map(([nome, e]) => `${nome} ${valor(e!)}`)].join(" · ")];
  };
  const [lido, detalhe] = ler(ativo ?? hoje);
  const maisLonga = useMemo(() => {
    const cada = Math.ceil(total / 24) || 1;
    return datas.reduce((maior, _, i) => { if (i % cada && i !== total - 1) return maior; const d = ler(i)[1]; return d.length > maior.length ? d : maior; }, "");
  }, [serie, dataEm, formatValue, labels, rangeLabels]);

  const cor = colors?.[0] ?? `color-mix(in oklab, ${corDaSerie(0)} 35%, var(--g-accent))`, cores = [cor, colors?.[1] ?? `color-mix(in oklab, ${cor} 62%, var(--g-text))`, colors?.[2] ?? `color-mix(in oklab, ${corDaSerie(1)} 82%, var(--g-text))`, colors?.[3] ?? "var(--g-muted)"];
  const series = [
    { tem: temReal, nome: t.actual, cor: cheia(cores[0]!) }, { tem: temPrevisto, nome: t.forecast, cor: pontilhada(cores[1]!) },
    { tem: temMeta, nome: t.target, cor: tracejada(cores[2]!) }, { tem: temAnterior, nome: t.previous, cor: cheia(cores[3]!) },
  ].filter(s => s.tem);
  // Montada só quando aparece: com 2.000 períodos, são 10.000 textos.
  const tabela = useMemo(() => {
    let linhas: string[][] | undefined;
    const celula = (v: number | null) => (v === null ? "–" : valor(v));
    return {
      colunas: [t.period, ...(temReal ? [t.actual] : []), ...(temPrevisto ? [t.forecast] : []), ...faixas.map((_, k) => nomeDaFaixa(k) || t.range), ...(temMeta ? [t.target] : []), ...(temAnterior ? [t.previous] : [])],
      get linhas() {
        return linhas ??= datas.map((d, i) => [dataEm(d, "reading"), ...(temReal ? [celula(real[i]!)] : []), ...(temPrevisto ? [celula(previsto[i]!)] : []), ...faixas.map(f => (f[i] ? t.between(valor(f[i]![0]), valor(f[i]![1])) : "–")), ...(temMeta ? [celula(meta[i]!)] : []), ...(temAnterior ? [celula(anterior[i]!)] : [])]);
      },
    };
  }, [serie, dataEm, formatValue, labels, rangeLabels]);

  return (
    <Moldura ref={ref} {...props} labels={labels} status={nada && status === "ready" ? "empty" : nada && status === "refreshing" ? "loading" : status} valor={lido} detalhe={detalhe} tabela={tabela} total={total} ativo={ativo} aoMudar={setFoco} legenda={legend ?? (temMeta || temAnterior) ? series : undefined}>
      {(largura, altura) => <Desenho serie={serie} datas={datas} largura={largura} altura={altura} hoje={hoje} ativo={ativo} aoMudar={setFoco} reta={curve === "linear"} faixas={showRanges} grade={showGrid} zero={includeZero} cores={cores} nome={t.forecast} valorEm={formatValue} dataEm={dataEm} maisLonga={maisLonga} />}
    </Moldura>
  );
});
