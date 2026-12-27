"use client";

import { forwardRef, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { useValor } from "../../ganchos/useValor";
import { Dica, dica } from "../../graficos/Dica";
import { caminho, comUnidade, larguraDe, marcas, resumido, solto, type Ponto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import { ajeitar, datasDoEixo, DIA, pertoDe, type Janela } from "./janela";
import styles from "./brush-chart.module.css";

export interface BrushChartDatum { date: Date | number; value: number }
export interface BrushChartAnnotation {
  date: Date | number;
  label: string;
  /** Aparece na leitura do dia. */
  description?: string;
}
export interface BrushChartProps {
  data: BrushChartDatum[];
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  /** Os números da margem. */
  formatTick?: (value: number) => string;
  formatDate?: (date: Date) => string;
  annotations?: BrushChartAnnotation[];
  /** O começo e o fim da janela, em milissegundos. */
  range?: [number, number];
  /** Sem ela, a janela começa com tudo. */
  defaultRange?: [number, number];
  onRangeChange?: (range: [number, number]) => void;
  /** A menor janela, em milissegundos. */
  minSpan?: number;
  height?: number;
  overviewHeight?: number;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const TOPO = 20;
const utc = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { ...o, timeZone: "UTC" });
const inteira = utc({ day: "numeric", month: "short", year: "numeric" }), semana = utc({ weekday: "short" }), noEixo = { dia: utc({ day: "numeric", month: "short" }), mes: utc({ month: "short" }), ano: utc({ year: "numeric" }) };
const dataInteira = (d: Date) => inteira.format(d);

export const BrushChart = forwardRef<HTMLElement, Omit<BrushChartProps, "ref">>(function BrushChart({ data, label, unit = "", formatValue = solto, formatTick = resumido, formatDate = dataInteira, annotations = [], range, defaultRange, onRangeChange, minSpan = 7 * DIA, height = 240, overviewHeight = 52, emptyLabel = "Ainda sem dados", className }, ref) {
  const id = useId(), caixa = useRef<HTMLDivElement>(null), mapa = useRef<HTMLDivElement>(null), pega = useRef<{ parte: "a" | "b" | "tudo"; x: number; de: Janela } | null>(null), w = useLargura(caixa) || 480;
  const pontos = useMemo(() => data.map(d => ({ t: +d.date, v: d.value })).filter(p => Number.isFinite(p.t) && Number.isFinite(p.v)).sort((a, b) => a.t - b.t), [data]), ts = useMemo(() => pontos.map(p => p.t), [pontos]), n = pontos.length, tudo: Janela = n ? [ts[0]!, ts[n - 1]!] : [0, 1];
  const [faixa, mudarFaixa] = useValor<Janela>(range, defaultRange ?? tudo, onRangeChange), [a, b] = ajeitar(faixa, tudo, minSpan), [ativo, setAtivo] = useState<number | null>(null), [porTecla, setPorTecla] = useState(false), [arrasta, setArrasta] = useState(false);
  const primeiro = n ? ts.findIndex(t => t >= a) : 0, ultimo = n ? ts.findLastIndex(t => t <= b) : -1, vistos = pontos.slice(Math.max(0, primeiro - 1), ultimo + 2), valores = vistos.map(p => p.v);
  const eixo = n ? marcas(Math.min(0, ...valores), Math.max(0, ...valores), 3) : [0, 25, 50, 75, 100], de = eixo[0]!, ate = eixo.at(-1)!, margem = Math.max(40, ...eixo.map(v => larguraDe(formatTick(v)) + 14)), dentro = Math.max(40, w - margem);
  const x = (t: number) => (b > a ? ((t - a) / (b - a)) * dentro : dentro / 2), y = (v: number) => TOPO + ((ate - v) / (ate - de)) * (height - TOPO - 6), i = ativo === null || !n ? null : Math.max(primeiro, Math.min(ultimo, ativo)), lido = i === null ? null : pontos[i]!;
  const menor = Math.min(0, ...pontos.map(p => p.v)), maior = Math.max(1e-9, ...pontos.map(p => p.v)), xm = (t: number) => (tudo[1] > tudo[0] ? ((t - tudo[0]) / (tudo[1] - tudo[0])) * dentro : 0), ym = (v: number) => 4 + ((maior - v) / (maior - menor || 1)) * (overviewHeight - 8);
  const linha = caminho(vistos.map((p): Ponto => [x(p.t), y(p.v)])), linhaDoMapa = useMemo(() => caminho(pontos.map((p): Ponto => [xm(p.t), ym(p.v)])), [pontos, dentro, overviewHeight]);
  const notas = annotations.map(o => ({ ...o, t: +o.date })).filter(o => n && o.t >= tudo[0] && o.t <= tudo[1]), dizer = (v: number) => comUnidade(formatValue(v), unit), dia = (t: number) => formatDate(new Date(t)), periodo = `${dia(a)} a ${dia(b)}`;
  const nota = lido ? notas.find(o => Math.abs(o.t - lido.t) < DIA / 2 || pertoDe(ts, o.t) === i) : undefined, antes = lido ? pontos[pertoDe(ts, lido.t - 7 * DIA)] : undefined;
  const mudou = lido && antes && antes.v && Math.abs(antes.t - (lido.t - 7 * DIA)) < DIA / 2 ? (lido.v - antes.v) / Math.abs(antes.v) : null, diaLido = lido ? `${semana.format(lido.t)}, ${dia(lido.t)}` : "";
  // O nome vai para a esquerda perto do fim, e some se cairia sobre o anterior; o ponto continua lá.
  let livre = -Infinity;
  const nomes = notas.filter(o => o.t >= a && o.t <= b).sort((o, p) => o.t - p.t).map(o => { const px = x(o.t), largo = larguraDe(o.label) + 12, vira = px + largo > dentro, inicio = vira ? px - largo : px, cabe = inicio >= livre && inicio >= 0; if (cabe) livre = inicio + largo + 6; return { ...o, px, vira, cabe }; });

  const mudar = (nova: Janela, presa: "a" | "b" | "tamanho") => { const certa = ajeitar(nova, tudo, minSpan, presa); if (certa[0] !== a || certa[1] !== b) mudarFaixa(certa); };
  const apontar = (event: PointerEvent) => { const px = event.clientX - caixa.current!.getBoundingClientRect().left; setPorTecla(false); setAtivo(px > dentro + 8 ? null : pertoDe(ts, a + (Math.max(0, Math.min(dentro, px)) / dentro) * (b - a))); };
  const teclar = (event: KeyboardEvent) => {
    const agora = i ?? ultimo, alvo = { ArrowRight: agora + 1, ArrowUp: agora + 1, ArrowLeft: agora - 1, ArrowDown: agora - 1, Home: primeiro, End: ultimo }[event.key];
    if (alvo !== undefined) { event.preventDefault(); setPorTecla(true); setAtivo(Math.max(primeiro, Math.min(ultimo, alvo))); } else if (event.key === "Escape" && ativo !== null) { event.stopPropagation(); setAtivo(null); }
  };
  const teclarJanela = (parte: "a" | "b" | "tudo") => (event: KeyboardEvent) => {
    if (event.key === "Escape") { if (a !== tudo[0] || b !== tudo[1]) { event.stopPropagation(); mudar(tudo, "a"); } return; }
    const passo = { ArrowRight: DIA, ArrowUp: DIA, ArrowLeft: -DIA, ArrowDown: -DIA, PageUp: 10 * DIA, PageDown: -10 * DIA, Home: -Infinity, End: Infinity }[event.key];
    if (passo === undefined) return;
    event.preventDefault();
    const curto = Math.min(minSpan, tudo[1] - tudo[0]);
    if (parte === "a") mudar([Math.max(tudo[0], Math.min(b - curto, a + passo)), b], "b");
    else if (parte === "b") mudar([a, Math.min(tudo[1], Math.max(a + curto, b + passo))], "a");
    else { const vai = Math.max(tudo[0] - a, Math.min(tudo[1] - b, passo)); mudar([a + vai, b + vai], "tamanho"); }
  };
  const noMapa = (event: PointerEvent) => { const r = mapa.current!.getBoundingClientRect(); return tudo[0] + (Math.max(0, Math.min(r.width, event.clientX - r.left)) / r.width) * (tudo[1] - tudo[0]); };
  const pegar = (event: PointerEvent) => {
    if (event.button || !n) return;
    const alvo = (event.target as Element).closest<HTMLElement>("[data-pega]"), parte = alvo?.dataset.pega as "a" | "b" | "tudo" | undefined, t = noMapa(event);
    let base: Janela = [a, b];
    // Um toque fora da janela a traz para cá, já na mão.
    if (!parte) { const meio = (b - a) / 2; base = ajeitar([t - meio, t + meio], tudo, minSpan, "tamanho"); mudar(base, "tamanho"); }
    pega.current = { parte: parte ?? "tudo", x: t, de: base };
    mapa.current!.setPointerCapture?.(event.pointerId);
    setArrasta(true); setAtivo(null);
  };
  const arrastar = (event: PointerEvent) => {
    const g = pega.current;
    if (!g) return;
    const vai = noMapa(event) - g.x, curto = Math.min(minSpan, tudo[1] - tudo[0]);
    if (g.parte === "a") mudar([Math.min(g.de[1] - curto, g.de[0] + vai), g.de[1]], "b"); else if (g.parte === "b") mudar([g.de[0], Math.max(g.de[0] + curto, g.de[1] + vai)], "a"); else mudar([g.de[0] + vai, g.de[1] + vai], "tamanho");
  };
  const soltar = () => { pega.current = null; setArrasta(false); };
  const controle = (nome: string, valor: number, texto: string) => ({ role: "slider", tabIndex: 0, "aria-label": nome, "aria-valuemin": tudo[0], "aria-valuemax": tudo[1], "aria-valuenow": valor, "aria-valuetext": texto });
  return (
    <figure ref={ref} aria-label={label} className={juntar(css.raiz, className)}>
      <div ref={caixa} role="group" aria-roledescription="gráfico" aria-label={n ? `${label}, ${periodo}. Use as setas esquerda e direita para ler os valores.` : `${label}. ${emptyLabel}`} tabIndex={n ? 0 : -1} className={css.area} style={{ height: height + 26 }}
        onKeyDown={n ? teclar : undefined} onPointerMove={n ? apontar : undefined} onPointerDown={n ? apontar : undefined} onPointerLeave={() => setAtivo(null)} onBlur={() => { setPorTecla(false); setAtivo(null); }} onFocus={event => { if (n && event.target.matches(":focus-visible")) { setPorTecla(true); setAtivo(ultimo); } }}>
        <svg width={w} height={height} aria-hidden="true">
          <clipPath id={id}><rect x={0} y={-4} width={dentro} height={height + 8} /></clipPath>
          {eixo.map(v => <line key={v} x1={0} x2={dentro} y1={y(v)} y2={y(v)} className={v ? css.grade : css.base} />)}
          {n ? <g clipPath={`url(#${id})`}><path d={`${linha}L${x(vistos.at(-1)!.t)},${y(0)}L${x(vistos[0]!.t)},${y(0)}Z`} className={styles.fundo} /><path d={linha} className={styles.linha} /></g> : null}
          {nomes.map((o, k) => <g key={k} className={styles.nota}><line x1={o.px} x2={o.px} y1={6} y2={y(0)} /><circle cx={o.px} cy={6} r={4} /></g>)}
          {lido ? <><line x1={x(lido.t)} x2={x(lido.t)} y1={0} y2={height} className={css.guia} /><circle cx={x(lido.t)} cy={y(lido.v)} r={4} className={styles.ponto} /></> : null}
        </svg>
        <div aria-hidden="true">
          {nomes.map((o, k) => (o.cabe ? <span key={k} className={`${css.marca} ${styles.nomeDaNota}`} data-vira={o.vira || undefined} style={{ top: 6, left: o.px }}>{o.label}</span> : null))}
          {eixo.map(v => <span key={v} className={css.marca} style={{ top: y(v), left: dentro + 10 }}>{formatTick(v)}</span>)}
          {n ? datasDoEixo([a, b], Math.max(2, Math.floor(dentro / 84))).map(d => { const px = x(d.t); return <span key={d.t} className={css.rotulo} data-beira={px < 24 ? "inicio" : px > dentro - 20 ? "fim" : undefined} style={{ top: height + 10, left: px }}>{noEixo[d.tipo].format(d.t)}</span>; }) : null}
        </div>
        {n ? null : <p className={css.vazio}>{emptyLabel}</p>}
        <Dica em={lido && !arrasta ? { x: x(lido.t), y: Math.max(48, y(lido.v)) } : null}>{lido ? <><p className={dica.nota}>{diaLido}</p><p className={dica.forte}>{dizer(lido.v)}</p>{mudou === null ? null : <p className={dica.nota}>{mudou > 0 ? "+" : ""}{solto(mudou * 100)}% em relação à semana anterior</p>}{nota ? <p>{nota.label}{nota.description ? <small className={dica.nota}> {nota.description}</small> : null}</p> : null}</> : null}</Dica>
      </div>
      {n > 1 ? (
        <div ref={mapa} className={styles.mapa} style={{ width: dentro, height: overviewHeight }} data-arrasta={arrasta || undefined} onPointerDown={pegar} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar} onDoubleClick={() => mudar(tudo, "a")}>
          <svg width={dentro} height={overviewHeight} aria-hidden="true">
            <clipPath id={`${id}m`}><rect x={xm(a)} y={0} width={Math.max(0, xm(b) - xm(a))} height={overviewHeight} /></clipPath>
            <path d={linhaDoMapa} className={styles.apagada} /><g clipPath={`url(#${id}m)`}><path d={`${linhaDoMapa}L${dentro},${overviewHeight}L0,${overviewHeight}Z`} className={styles.fundo} /><path d={linhaDoMapa} className={styles.linha} strokeWidth={1.5} /></g>
            {notas.map((o, k) => <circle key={k} cx={xm(o.t)} cy={4} r={2} className={styles.pontoDaNota} />)}
          </svg>
          <div {...controle(`Janela de ${label}`, a, periodo)} aria-roledescription="janela de período" data-pega="tudo" className={styles.janela} style={{ left: xm(a), width: xm(b) - xm(a) }} onKeyDown={teclarJanela("tudo")} />
          <div {...controle("Início da janela", a, dia(a))} data-pega="a" className={styles.ponta} style={{ left: xm(a) }} onKeyDown={teclarJanela("a")} />
          <div {...controle("Fim da janela", b, dia(b))} data-pega="b" className={styles.ponta} style={{ left: xm(b) }} onKeyDown={teclarJanela("b")} />
        </div>
      ) : null}
      <ParaLeitor titulo={n ? `${label}, ${periodo}` : label} resumo={n ? `${label}, ${dia(tudo[0])} a ${dia(tudo[1])}. Mostrando ${periodo}.` : `${label}. ${emptyLabel}.`} colunas={["Data", label, "Evento"]} linhas={n ? pontos.slice(primeiro, ultimo + 1).map((p, k) => [dia(p.t), dizer(p.v), notas.filter(o => pertoDe(ts, o.t) === primeiro + k).map(o => o.label).join(", ")]) : []}
        aviso={porTecla && lido ? `${diaLido}, ${dizer(lido.v)}${nota ? `. ${[nota.label, nota.description].filter(Boolean).join(": ")}` : ""}` : ""} />
    </figure>
  );
});

export default BrushChart;
