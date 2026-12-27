"use client";

import { forwardRef, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { useValor } from "../../ganchos/useValor";
import { Dica, dica } from "../../graficos/Dica";
import { caminho, comUnidade, corDaParte, larguraDe, maisPerto, solto, type Ponto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { Legenda } from "../../graficos/Legenda";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import { empilhar } from "./empilhar";
import styles from "./streamgraph.module.css";

export interface StreamgraphSeries { key: string; label: string; color?: string }
export interface StreamgraphDatum {
  key: string;
  label: string;
  /** O que vai embaixo do gráfico. Sem ele, nada: assim dá para nomear só alguns pontos. */
  axisLabel?: string;
  values: Record<string, number | undefined>;
}
export interface StreamgraphProps {
  data: StreamgraphDatum[];
  series: StreamgraphSeries[];
  label: string;
  unit?: string;
  height?: number;
  /** `wiggle` deixa as bordas mais planas, `silhouette` centra, `zero` apoia tudo na base. */
  offset?: "wiggle" | "silhouette" | "zero";
  formatValue?: (value: number, series: StreamgraphSeries) => string;
  hiddenSeries?: string[];
  defaultHiddenSeries?: string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  onActiveChange?: (index: number | null, seriesKey: string | null) => void;
  legend?: boolean;
  /** Escreve o nome dentro da camada, onde ela é mais larga. */
  directLabels?: boolean;
  /** O nome da primeira coluna, para o leitor de tela. */
  categoryLabel?: string;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

export const Streamgraph = forwardRef<HTMLElement, Omit<StreamgraphProps, "ref">>(function Streamgraph({ data, series, label, unit = "", height = 260, offset = "wiggle", formatValue, hiddenSeries, defaultHiddenSeries = [], onHiddenSeriesChange, onActiveChange, legend = true, directLabels = true, categoryLabel = "Data", emptyLabel = "Sem dados neste período", className }, ref) {
  const caixa = useRef<HTMLDivElement>(null), w = useLargura(caixa) || 480, n = data.length, fim = n - 1, [ocultas, mudarOcultas] = useValor(hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange);
  const [ativo, setAtivo] = useState<{ i: number; key: string | null } | null>(null), [porTecla, setPorTecla] = useState(false);
  const vistas = useMemo(() => series.filter(s => !ocultas.includes(s.key)), [series, ocultas]), valorDe = (d: StreamgraphDatum, s: StreamgraphSeries) => { const v = d.values[s.key]; return v !== undefined && Number.isFinite(v) ? Math.max(0, v) : 0; };
  const camadas = useMemo(() => empilhar(vistas.map(s => data.map(d => valorDe(d, s))), offset), [vistas, data, offset]);
  const baixo = Math.min(0, ...camadas.flatMap(c => c.de)), alto = Math.max(...camadas.flatMap(c => c.ate), baixo), tem = n > 1 && alto > baixo, x = (p: number) => (fim > 0 ? (p / fim) * w : w / 2), y = (v: number) => 4 + ((alto - v) / (alto - baixo || 1)) * (height - 8);
  const dizer = (v: number, s: StreamgraphSeries) => comUnidade(formatValue ? formatValue(v, s) : solto(v), unit), cor = (s: StreamgraphSeries) => corDaParte(series.indexOf(s), s.color), temNomes = data.some(d => d.axisLabel);
  const i = ativo && tem ? Math.min(ativo.i, fim) : null, dia = i === null ? null : data[i]!, decima = [...camadas].reverse().map(c => vistas[c.i]!), lida = vistas.find(s => s.key === ativo?.key) ?? null;
  const total = dia ? vistas.reduce((a, s) => a + valorDe(dia, s), 0) : 0;

  const mudar = (novo: { i: number; key: string | null } | null) => { if (novo?.i === ativo?.i && novo?.key === ativo?.key) return; setAtivo(novo); onActiveChange?.(novo?.i ?? null, novo?.key ?? null); };
  const apontar = (event: PointerEvent) => {
    const r = caixa.current!.getBoundingClientRect(), px = event.clientX - r.left, v = alto - ((event.clientY - r.top - 4) / (height - 8)) * (alto - baixo), p = Math.max(0, Math.min(fim, (px / r.width) * fim)), a = Math.floor(p), t = p - a;
    const entre = (l: number[]) => l[a]! + ((l[a + 1] ?? l[a]!) - l[a]!) * t, camada = camadas.find(c => v >= entre(c.de) && v <= entre(c.ate));
    setPorTecla(false); mudar({ i: maisPerto(px, n, 0, r.width), key: camada ? vistas[camada.i]!.key : null });
  };
  const teclar = (event: KeyboardEvent) => {
    if (event.key === "Escape") { if (ativo) { event.stopPropagation(); mudar(null); } return; }
    const agora = i ?? fim, lado = { ArrowRight: agora + 1, ArrowLeft: agora - 1, Home: 0, End: fim }[event.key], rumo = { ArrowDown: 1, ArrowUp: -1 }[event.key], onde = lida ? decima.indexOf(lida) : -1;
    if (lado === undefined && !rumo) return;
    event.preventDefault(); setPorTecla(true);
    mudar({ i: Math.max(0, Math.min(fim, lado ?? agora)), key: rumo ? decima[onde < 0 ? (rumo > 0 ? 0 : decima.length - 1) : Math.max(0, Math.min(decima.length - 1, onde + rumo))]!.key : ativo?.key ?? null });
  };
  /** O ponto em que a camada tem mais altura e o nome cabe por inteiro. */
  const nomeEm = (c: (typeof camadas)[number]) => {
    const meio = larguraDe(vistas[c.i]!.label) / 2 + 6, altura = (p: number) => y(c.de[p]!) - y(c.ate[p]!);
    let p = -1; for (let k = 0; k <= fim; k++) if (altura(k) > 20 && (p < 0 || altura(k) > altura(p))) p = k;
    return p < 0 || meio * 2 > w ? null : { x: Math.max(meio, Math.min(w - meio, x(p))), y: (y(c.de[p]!) + y(c.ate[p]!)) / 2 };
  };
  return (
    <figure ref={ref} aria-label={label} className={juntar(css.raiz, className)}>
      {legend && series.length ? <Legenda rotulo={`Camadas de ${label}`} itens={series.map(s => ({ key: s.key, label: s.label, cor: cor(s) }))} ocultas={ocultas} aoMudar={mudarOcultas} /> : null}
      <div ref={caixa} role="group" aria-roledescription="gráfico de fluxo" aria-label={`${label}. Use as setas esquerda e direita para andar no tempo, e para cima e para baixo para trocar de camada.`} tabIndex={tem ? 0 : -1} className={css.area} style={{ height: height + (temNomes ? 24 : 0) }}
        onKeyDown={tem ? teclar : undefined} onPointerMove={tem ? apontar : undefined} onPointerDown={tem ? apontar : undefined} onPointerLeave={() => mudar(null)} onBlur={() => { setPorTecla(false); mudar(null); }} onFocus={event => { if (tem && event.target.matches(":focus-visible")) { setPorTecla(true); mudar({ i: fim, key: null }); } }}>
        <svg width={w} height={height} aria-hidden="true">
          {tem ? camadas.map(c => {
            const s = vistas[c.i]!, cima = caminho(c.ate.map((v, p): Ponto => [x(p), y(v)])), volta = caminho(c.de.map((v, p): Ponto => [x(p), y(v)]).reverse());
            return <path key={s.key} d={`${cima}L${volta.slice(1)}Z`} className={styles.camada} data-longe={(lida && s !== lida) || undefined} style={{ "--_cor": cor(s) } as CSSProperties} />;
          }) : null}
          {i !== null ? <line x1={x(i)} x2={x(i)} y1={0} y2={height} className={styles.guia} /> : null}
          {tem && directLabels ? camadas.map(c => { const em = nomeEm(c), s = vistas[c.i]!; return em ? <text key={s.key} x={em.x} y={em.y} textAnchor="middle" dominantBaseline="central" className={styles.nome} data-longe={(lida && s !== lida) || undefined}>{s.label}</text> : null; }) : null}
        </svg>
        {temNomes ? <div aria-hidden="true">{data.map((d, p) => <span key={d.key} className={css.rotulo} data-beira={p === 0 ? "inicio" : p === fim ? "fim" : undefined} style={{ top: height + 10, left: x(p) }}>{d.axisLabel}</span>)}</div> : null}
        {tem ? null : <p className={css.vazio}>{emptyLabel}</p>}
        <Dica em={i === null ? null : { x: x(i), y: height / 2 }}>{dia ? <><p>{dia.label}</p>{decima.map(s => <p key={s.key} className={dica.linha} data-active={s === lida ? "" : undefined} data-dim={lida && s !== lida ? "" : undefined}><i style={{ "--_cor": cor(s) } as CSSProperties} /><span className={dica.nome}>{s.label}</span><span className={dica.valor}>{dizer(valorDe(dia, s), s)}</span></p>)}</> : null}</Dica>
      </div>
      <ParaLeitor titulo={label} resumo={tem ? `${label}, ${data[0]!.label} a ${data[fim]!.label}. ${vistas.map(s => `${s.label}, último valor ${dizer(valorDe(data[fim]!, s), s)}.`).join(" ")}` : `${label}. ${emptyLabel}.`} colunas={[categoryLabel, ...series.map(s => s.label)]} linhas={data.map(d => [d.label, ...series.map(s => dizer(valorDe(d, s), s))])}
        aviso={porTecla && dia ? `${dia.label}. ${lida ? `${lida.label} ${dizer(valorDe(dia, lida), lida)}, ` : ""}${vistas.length === 1 ? "1 camada" : `${vistas.length} camadas`}, ${comUnidade(solto(total), unit)} no total` : ""} />
    </figure>
  );
});

export default Streamgraph;
