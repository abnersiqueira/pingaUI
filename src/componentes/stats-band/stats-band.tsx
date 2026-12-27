"use client";

import { forwardRef, useId, useRef, useState, type CSSProperties } from "react";
import { useNaTela } from "../../ganchos/useNaTela";
import { juntar } from "../../pecas/aparencia";
import { AnimatedCounter } from "../animated-counter/animated-counter";
import SegmentedControl from "../segmented-control/segmented-control";
import { lugar, mundo, terra } from "./mundo";
import styles from "./stats-band.module.css";

/**
 * Um desenho pequeno que prova o número ao lado.
 * `trend`: a linha de uma série, da mais velha à mais nova. `uptime`: uma barra por dia, em porcentagem.
 * `distribution`: faixas iguais de 0 a `max`, com destaque até `marker`. `map`: o mundo em pontos, com `[longitude, latitude]` acesos.
 */
export type StatVisual =
  | { kind: "trend"; values: number[] }
  | { kind: "uptime"; days: number[] }
  | { kind: "distribution"; bins: number[]; max: number; marker: number }
  | { kind: "map"; points: [number, number][] };
export interface Stat {
  /** O número final: a contagem vai até ele. */
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** `compact` escreve 2,3 mi no lugar de 2.300.000. */
  notation?: "standard" | "compact";
  label: string;
  /** Uma linha curta embaixo. */
  detail?: string;
  /** Toma o lugar de `detail` com o mouse em cima ou o foco. */
  context?: string;
  visual?: StatVisual;
}
export type StatsBandLayout = "plain" | "divided";
export interface StatsBandProps {
  /** Três ou quatro é o que se lê melhor. */
  stats?: Stat[];
  /** `plain` separa só por espaço; `divided`, por linhas finas. */
  layout?: StatsBandLayout;
  title?: string;
  description?: string;
  /** Quantos segundos cada número leva para contar. */
  duration?: number;
  locale?: string;
  className?: string;
}

const exemplo: Stat[] = [
  { value: 1_840_000, notation: "compact", label: "Conversas neste ano", detail: "De 3.200 equipes", context: "Eram 920 mil no ano passado", visual: { kind: "trend", values: [62, 70, 68, 84, 96, 103, 121, 134, 150, 171, 188, 214] } },
  { value: 99.98, suffix: "%", decimals: 2, label: "No ar nos últimos 60 dias", detail: "Medido a cada minuto", context: "17 minutos fora, quase todos no dia 9", visual: { kind: "uptime", days: Array.from({ length: 60 }, (_, i) => (i === 18 ? 97.6 : i === 43 ? 99.2 : 100)) } },
  { value: 42, suffix: "s", label: "Para a primeira resposta", detail: "Metade das conversas espera menos", context: "Eram 3 minutos antes dos fluxos", visual: { kind: "distribution", bins: [38, 31, 22, 15, 11, 8, 5, 4, 3, 2, 2, 1], max: 240, marker: 42 } },
  { value: 18, label: "Países com equipes", detail: "O suporte fala português e espanhol", context: "Cinco chegaram neste ano", visual: { kind: "map", points: [[-46, -23], [-60, -3], [-58, -34], [-70, -33], [-74, 4], [-77, -12], [-99, 19], [-80, 25], [-9, 38], [-3, 40], [2, 48], [13, 52], [13, -8], [32, -25], [139, 35], [103, 1], [151, -33], [-73, 40]] } },
];

function Desenho({ visual }: { visual: StatVisual }) {
  const id = useId();
  if (visual.kind === "trend") {
    const { values } = visual, maior = Math.max(...values), menor = Math.min(...values, maior), alto = (v: number) => 44 - (maior === menor ? 0.5 : (v - menor) / (maior - menor)) * 38;
    if (values.length < 2) return null;
    const linha = values.map((v, i) => `${i ? "L" : "M"}${(i / (values.length - 1)) * 200} ${alto(v)}`).join("");
    return <svg className={styles.serie} viewBox="0 0 200 48" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity="0.32" /><stop offset="1" stopColor="currentColor" stopOpacity="0.08" /></linearGradient></defs><path d={`${linha}L200 48L0 48Z`} fill={`url(#${id})`} /><path d={linha} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg>;
  }
  if (visual.kind === "map") {
    const acesos = new Set(visual.points.map(p => lugar(p).join()));
    return <svg className={styles.mapa} viewBox={`0 0 ${mundo.colunas} ${mundo.linhas}`} aria-hidden="true">{terra.filter(p => !acesos.has(p.join())).map(([x, y]) => <circle key={`${x},${y}`} cx={x + 0.5} cy={y + 0.5} r="0.3" />)}{[...acesos].map(p => { const [x, y] = p.split(",").map(Number) as [number, number]; return <circle key={p} cx={x + 0.5} cy={y + 0.5} r="0.55" className={styles.aceso} />; })}</svg>;
  }
  // Um dia com queda pequena sumiria na escala de verdade: cada ponto perdido encurta bem a barra.
  const barras = visual.kind === "uptime" ? visual.days.map(d => ({ alto: d >= 100 ? 100 : Math.max(18, 82 - (100 - d) * 16), forte: d < 100 }))
    : visual.bins.map((b, i) => ({ alto: Math.max(3, (100 * b) / Math.max(1, ...visual.bins)), forte: (i * visual.max) / visual.bins.length < visual.marker }));
  return <div className={styles.barras} data-tipo={visual.kind} aria-hidden="true">{barras.map((b, i) => <i key={i} data-forte={b.forte || undefined} style={{ height: `${b.alto}%`, "--_i": i / barras.length } as CSSProperties} />)}</div>;
}

export const StatsBand = forwardRef<HTMLElement, StatsBandProps>(function StatsBand({ stats = exemplo, layout = "plain", title, description, duration, locale = "pt-BR", className }, ref) {
  const id = useId(), faixa = useRef<HTMLDListElement>(null), [vista, setVista] = useState(false);
  useNaTela(faixa, ver => { if (ver) setVista(true); }, !vista);
  /** O número e a unidade separados, para a unidade sair menor. */
  const partes = ({ value, decimals, notation, suffix }: Stat) => {
    if (notation !== "compact") return { valor: value, casas: decimals ?? 0, unidade: suffix };
    const p = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: decimals ?? 1 }).formatToParts(value), tem = (tipo: string) => p.find(x => x.type === tipo)?.value;
    const casas = tem("fraction")?.length ?? 0, sinal = value < 0 ? -1 : 1;
    return { valor: sinal * Number(`${p.filter(x => x.type === "integer").map(x => x.value).join("")}.${tem("fraction") ?? 0}`), casas, unidade: [tem("compact"), suffix].filter(Boolean).join(" ") };
  };
  return (
    <section ref={ref} className={juntar(styles.raiz, className)} data-layout={layout} aria-labelledby={title ? id : undefined}>
      {title || description ? <header>{title ? <h2 id={id}>{title}</h2> : null}{description ? <p>{description}</p> : null}</header> : null}
      <dl ref={faixa} className={styles.faixa} data-vista={vista || undefined}>
        {stats.map((s, i) => {
          const { valor, casas, unidade } = partes(s);
          return (
            <div key={`${s.label}${i}`} className={styles.item} tabIndex={s.context ? 0 : undefined} data-contexto={s.context ? "" : undefined}>
              <dt>{s.label}</dt>
              <dd className={styles.numero}>{s.prefix ? <small>{s.prefix}</small> : null}<AnimatedCounter value={valor} decimals={casas} animateOnView locale={locale} transition={duration === undefined ? undefined : { duration }} />{unidade ? <small>{unidade}</small> : null}</dd>
              {s.detail || s.context ? <dd className={styles.detalhe}>{s.detail ? <span>{s.detail}</span> : null}{s.context ? <span>{s.context}</span> : null}</dd> : null}
              {s.visual ? <dd className={styles.desenho}><Desenho visual={s.visual} /></dd> : null}
            </div>
          );
        })}
      </dl>
    </section>
  );
});

export function StatsBandBlock() {
  const [layout, setLayout] = useState<StatsBandLayout>("plain");
  return <div className={styles.mostra}><SegmentedControl label="Divisão dos números" options={[{ value: "plain", label: "Só espaço" }, { value: "divided", label: "Com linhas" }]} value={layout} onValueChange={v => setLayout(v as StatsBandLayout)} /><StatsBand key={layout} layout={layout} /></div>;
}

export default StatsBandBlock;
