"use client";

import { forwardRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { corDaSerie, numero } from "../../graficos/escala";
import { Moldura, type ChartBaseProps, type ChartLabels, type ChartPart } from "../../graficos/Moldura";
import { juntar } from "../../pecas/aparencia";
import { maiorPerda, partes, razao, soma, taxa, tracar } from "./contas";
import styles from "./funnel-chart.module.css";

export interface FunnelStage {
  /** Sem ele, vale o `label`. */
  id?: string;
  label: string;
  /** Quantos chegaram aqui. Com `segments`, um número por segmento: a soma é o total. */
  value: number | number[];
  /** O mesmo, no período com que se compara. */
  previous?: number | number[];
}

export interface FunnelLabels extends ChartLabels {
  stage: string; value: string; rate: string; total: string; current: string; previous: string; unsplit: string; biggestLoss: string;
  /** Parado, depois da taxa do começo ao fim. */
  summary: (first: string, last: string) => string;
  start: (stage: string) => string;
  step: (from: string, to: string) => string;
  lost: (value: string, count: number) => string;
  gained: (value: string, count: number) => string;
  kept: string;
  ofStart: (rate: string) => string;
  before: (value: string) => string;
  noRate: (stage: string) => string;
}
const padrao: Omit<FunnelLabels, keyof ChartLabels> = {
  stage: "Etapa", value: "Quantidade", rate: "Da etapa anterior", total: "Do início", current: "Este período", previous: "Período anterior", unsplit: "Sem divisão", biggestLoss: "Maior perda",
  summary: (de, ate) => `de ${de} até ${ate}`, start: etapa => `${etapa}, onde o funil começa`, step: (de, para) => `de ${de} para ${para}`,
  lost: (v, n) => `${v} ${n === 1 ? "saiu" : "saíram"}`, gained: v => `${v} a mais`, kept: "ninguém saiu",
  ofStart: t => `${t} do início`, before: v => `antes ${v}`, noRate: etapa => `${etapa} está em zero, não há taxa`,
};

export type FunnelPart = ChartPart | "stage" | "stageName" | "stageValue" | "rate" | "loss" | "shape" | "previous";
export interface FunnelChartProps extends Omit<ChartBaseProps, "labels" | "classNames"> {
  /** De 2 a 12, na ordem do caminho. */
  stages: FunnelStage[];
  /** Nome de cada parte de `value`, como os canais. Até 4. */
  segments?: string[];
  /** `auto` deita o funil quando os nomes cabem e o põe em pé quando não cabem. */
  orientation?: "auto" | "horizontal" | "vertical";
  /** Como uma etapa vira a próxima. */
  curve?: "smooth" | "straight";
  /** O que é perder mais: em quantidade ou em taxa. */
  lossBy?: "count" | "rate";
  formatValue?: (value: number) => string;
  /** Clique, toque, Enter ou espaço em uma etapa. */
  onStageSelect?: (stage: FunnelStage, index: number) => void;
  /** `id` (ou `label`) da etapa escolhida: fica marcada e dá a leitura do cabeçalho. */
  selectedStage?: string | null;
  labels?: Partial<FunnelLabels>;
  classNames?: Partial<Record<FunnelPart, string>>;
}

const inteiro = numero();
/** Altura mínima de uma etapa em pé: três linhas de texto, e mais que os 44 px do toque. Se o texto pedir mais, o SVG estica junto. */
const LINHA = 54;

export const FunnelChart = forwardRef<HTMLElement, FunnelChartProps>(function FunnelChart({
  stages, segments = [], orientation = "auto", curve = "smooth", lossBy = "count", formatValue = inteiro, onStageSelect, selectedStage,
  labels, classNames: c = {}, status = "ready", colors, onKeyDown, ...props
}, ref) {
  const t = { ...padrao, ...labels }, n = stages.length, ultima = n - 1;
  const [apontada, setApontada] = useState<number | null>(null);
  const ativo = apontada !== null && apontada < n ? apontada : null;
  const escolhida = selectedStage == null ? -1 : stages.findIndex(e => (e.id ?? e.label) === selectedStage);
  const foco = ativo ?? (escolhida < 0 ? null : escolhida);

  const nome = (i: number) => stages[i]!.label;
  const divididas = stages.map(e => partes(e.value, segments.length)), totais = stages.map(e => soma(e.value));
  const antes = stages.map(e => (e.previous === undefined ? undefined : soma(e.previous)));
  const compara = n > 0 && antes.every(v => v !== undefined), perda = maiorPerda(totais, lossBy);
  /** Taxa de `i` sobre `base`, agora e antes. */
  const de = (i: number, base: number) => razao(totais[i]!, totais[base]!);
  const deAntes = (i: number, base: number) => (antes[i] === undefined || antes[base] === undefined ? undefined : razao(antes[i], antes[base]));

  const ler = (): [valor: string, detalhe: string] => {
    if (!n) return ["–", ""];
    const i = foco ?? (n === 1 ? 0 : null);
    if (i === 0) return [formatValue(totais[0]!), antes[0] === undefined ? t.start(nome(0)) : `${t.start(nome(0))}, ${t.before(formatValue(antes[0]))}`];
    const base = i === null ? 0 : i - 1, fim = i ?? ultima, r = de(fim, base), rAntes = deAntes(fim, base), comAntes = rAntes === undefined ? "" : `, ${t.before(taxa(rAntes))}`;
    if (i === null) {
      const quanto = perda < 0 ? "" : lossBy === "rate" ? taxa(1 - de(perda, perda - 1)!) : formatValue(totais[perda - 1]! - totais[perda]!);
      return [taxa(r), (r === undefined ? t.noRate(nome(0)) : t.summary(nome(0), nome(ultima)) + comAntes) + (quanto && `. ${t.biggestLoss}: ${quanto} ${t.step(nome(perda - 1), nome(perda))}`)];
    }
    const doInicio = totais[0] ? `. ${t.ofStart(taxa(de(i, 0)))}` : "";
    if (r === undefined) return [formatValue(totais[i]!), `${nome(i)}. ${t.noRate(nome(base))}${doInicio}`];
    const saldo = totais[i]! - totais[base]!, movimento = saldo < 0 ? t.lost(formatValue(-saldo), -saldo) : saldo > 0 ? t.gained(formatValue(saldo), saldo) : t.kept;
    return [taxa(r), `${t.step(nome(base), nome(i))}${comAntes}, ${movimento}${doInicio}`];
  };
  const [valor, detalhe] = ler();

  // A parte "Sem divisão" só aparece se houver o que pôr nela.
  const series = segments.length ? [...segments, t.unsplit].map((s, k) => ({ nome: s, k, cor: k === segments.length ? "var(--g-muted)" : corDaSerie(k, colors) })).filter(s => s.k < segments.length || divididas.some(p => p[s.k])) : [];
  /** Etapa que veio só com o total: o que é de cada segmento não se sabe, e não vira zero. */
  const dividida = (i: number) => Array.isArray(stages[i]?.value), sabe = (i: number, k: number) => dividida(i) || k === segments.length;
  const legenda = series.map(({ nome: s, k, cor }) => {
    const i = foco ?? ultima, base = foco === null ? 0 : i - 1;
    const r = base >= 0 && sabe(i, k) && dividida(i) === dividida(base) ? razao(divididas[i]![k]!, divididas[base]![k]!) : undefined;
    const lido = [foco !== null && sabe(i, k) && formatValue(divididas[i]![k]!), r !== undefined && taxa(r)].filter(Boolean).join(", ");
    return { nome: lido ? `${s}: ${lido}` : s, cor };
  });
  /** Sem segmentos: uma cor só, ou uma por etapa, na ordem de `colors`. */
  const corDaEtapa = (i: number) => colors?.[Math.min(i, colors.length - 1)] ?? corDaSerie(0);
  if (compara) legenda.push(...(series.length ? [] : [{ nome: t.current, cor: corDaEtapa(0) }]), { nome: t.previous, cor: "repeating-linear-gradient(90deg, var(--g-text) 0 4px, #0000 4px 6px) center / 100% 2px no-repeat" });

  const escolher = (i: number) => onStageSelect?.(stages[i]!, i);
  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    const area = e.target as HTMLElement;
    if (e.defaultPrevented || !area.matches("[role=group]")) return;
    if ((e.key === "Enter" || e.key === " ") && ativo !== null && onStageSelect) { e.preventDefault(); if (!e.repeat) escolher(ativo); }
    // A moldura anda e anuncia com as setas de lado: em pé, as de cima e de baixo fazem o mesmo.
    const lado = { ArrowDown: "ArrowRight", ArrowUp: "ArrowLeft" }[e.key];
    if (lado && area.querySelector("[data-orientation=vertical]")) { e.preventDefault(); area.dispatchEvent(new window.KeyboardEvent("keydown", { key: lado, bubbles: true, cancelable: true })); }
  };

  const desenhar = (largura: number, altura: number) => {
    const letras = Math.max(...stages.flatMap((e, i) => [...e.label.split(/\s/).map(p => p.length * 6.6), formatValue(totais[i]!).length * 7.6]));
    const vertical = orientation === "vertical" || (orientation === "auto" && largura / n < Math.max(80, letras + 10));
    // Ao longo do funil, px. Na largura dele, 200 unidades esticadas pelo SVG: o CSS decide o tamanho.
    const comprimento = vertical ? Math.max(altura, n * LINHA) : largura, passo = comprimento / n, { faixa, linha } = tracar(vertical, curve === "straight");
    const maximo = Math.max(...totais, ...(compara ? antes as number[] : [])) || 1, escala = (v: number) => (v ? Math.max(1.5, v / maximo * 198) : 0);
    /** Onde cada segmento da etapa `de` começa e acaba, na medida da etapa `em`. */
    const cortes = (de: number, em = de) => { const w = escala(totais[em]!); let c = 100 - w / 2; return [c, ...divididas[de]!.map(v => (c += totais[de] ? v / totais[de]! * w : 0))]; };
    const lado = (i: number, a: number, b: number) => ({ de: i * passo + (i ? 1 : 0), ate: (i + 1) * passo - (i < ultima ? 1 : 0), inicio: a, fim: b });
    const contorno = (sinal: number) => linha(antes.map((v, i) => ({ de: i * passo, ate: (i + 1) * passo, inicio: 100 + sinal * escala(v!) / 2, fim: 100 + sinal * escala(antes[i + 1] ?? v!) / 2 })));
    const onde = (e: PointerEvent | MouseEvent) => {
      const b = e.currentTarget.getBoundingClientRect(), r = vertical ? (e.clientY - b.top) / b.height : (e.clientX - b.left) / b.width;
      return Math.max(0, Math.min(ultima, Math.floor(r * n)));
    };
    return (
      <div className={styles.funil} data-orientation={vertical ? "vertical" : "horizontal"} data-select={onStageSelect ? "" : undefined} style={{ minHeight: altura, "--_n": n } as CSSProperties}
        onPointerMove={e => setApontada(onde(e))} onClick={e => { const i = onde(e); setApontada(i); escolher(i); }}>
        {stages.map((e, i) => (
          <div key={e.id ?? i} className={juntar(styles.etapa, c.stage)} data-etapa="" data-selected={i === escolhida || undefined}>
            <span className={juntar(styles.nome, c.stageName)}>{e.label}</span>
            <strong className={c.stageValue}>{formatValue(totais[i]!)}</strong>
            <span className={c.rate}>{i ? taxa(de(i, i - 1)) : ""}</span>
            {perda > 0 ? <em className={i === perda ? c.loss : undefined}>{i === perda ? t.biggestLoss : ""}</em> : null}
          </div>
        ))}
        <svg className={c.shape} viewBox={vertical ? `0 0 200 ${comprimento}` : `0 0 ${comprimento} 200`} preserveAspectRatio="none" aria-hidden="true">
          {stages.map((e, i) => (
            <g key={e.id ?? i} data-trecho="" data-off={(foco !== null && foco !== i) || undefined}>
              {(series.length ? series : [{ k: -1, cor: corDaEtapa(i) }]).map(({ k, cor }) => {
                const prox = Math.min(i + 1, ultima), a = cortes(i), b = cortes(dividida(i) === dividida(prox) && totais[prox] ? prox : i, prox);
                const [c0, c1] = k < 0 ? [0, a.length - 1] : [k, k + 1];
                return <path key={k} fill={cor} d={faixa(lado(i, a[c0]!, b[c0]!), lado(i, a[c1]!, b[c1]!))} />;
              })}
            </g>
          ))}
          {compara ? <path className={juntar(styles.antes, c.previous)} data-previous="" d={contorno(-1) + contorno(1)} /> : null}
        </svg>
      </div>
    );
  };

  const daEtapa = (e: FunnelStage, i: number) => (onStageSelect ? <button type="button" className={styles.escolher} aria-pressed={selectedStage === undefined ? undefined : i === escolhida} onClick={() => escolher(i)}>{e.label}</button> : e.label);
  return (
    <Moldura {...props} ref={ref} labels={labels} status={n || status === "loading" || status === "error" ? status : status === "refreshing" ? "loading" : "empty"}
      classNames={{ ...c, detail: juntar(styles.detalhe, c.detail), legend: juntar(series.length > 0 && styles.legenda, c.legend) }}
      onKeyDown={teclar} valor={valor} detalhe={detalhe} total={n} ativo={ativo} aoMudar={setApontada} legenda={legenda}
      tabela={{
        colunas: [t.stage, t.value, t.rate, t.total, ...(compara ? [t.previous] : []), ...series.map(s => s.nome)],
        linhas: stages.map((e, i) => [
          daEtapa(e, i), formatValue(totais[i]!), (i ? taxa(de(i, i - 1)) : "–") + (i === perda ? ` (${t.biggestLoss.toLowerCase()})` : ""), taxa(de(i, 0)),
          ...(compara ? [formatValue(antes[i]!)] : []), ...series.map(s => (sabe(i, s.k) ? formatValue(divididas[i]![s.k]!) : "–")),
        ]),
      }}>
      {desenhar}
    </Moldura>
  );
});
