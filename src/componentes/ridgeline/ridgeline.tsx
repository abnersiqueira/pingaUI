"use client";

import { forwardRef, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { useValor } from "../../ganchos/useValor";
import { Dica, dica } from "../../graficos/Dica";
import { caminho, larguraDe, marcas, numero, solto, type Ponto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import { densidade, largura, quantil } from "./densidade";
import styles from "./ridgeline.module.css";

export interface RidgelineSeries {
  id: string;
  label: string;
  /** Todos os valores medidos, em qualquer ordem. */
  values: number[];
}
export interface RidgelineProps {
  series: RidgelineSeries[];
  label: string;
  /** Vai colada ao número. */
  unit?: string;
  formatValue?: (value: number) => string;
  /** Sem ele, o que couber todas as curvas. */
  domain?: [number, number];
  /** Quantas linhas de altura a crista mais alta ocupa. */
  overlap?: number;
  rowHeight?: number;
  /** O alisamento, na unidade dos valores. Sem ele, sai dos próprios dados. */
  bandwidth?: number;
  /** A cor acompanha a mediana. */
  tint?: boolean;
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const PASSOS = 72, EIXO = 28;

export const Ridgeline = forwardRef<HTMLElement, Omit<RidgelineProps, "ref">>(function Ridgeline({ series, label, unit = "", formatValue = solto, domain, overlap = 2.4, rowHeight = 30, bandwidth, tint = true, active, defaultActive = null, onActiveChange, emptyLabel = "Ainda sem dados", className }, ref) {
  const id = useId(), caixa = useRef<HTMLDivElement>(null), w = useLargura(caixa) || 480, [ativa, mudar] = useValor<string | null>(active, defaultActive, onActiveChange), [em, setEm] = useState<number | null>(null), [porTecla, setPorTecla] = useState(false);
  const de0 = domain?.[0], ate0 = domain?.[1], dizer = (v: number) => `${formatValue(v)}${unit}`;
  const { linhas, eixo } = useMemo(() => {
    const cheias = series.map(s => ({ s, ordem: s.values.filter(Number.isFinite).sort((a, b) => a - b) })).filter(l => l.ordem.length).map(l => ({ ...l, h: bandwidth ?? largura(l.ordem) }));
    if (!cheias.length) return { linhas: [], eixo: [0, 1] };
    const menor = Math.min(...cheias.map(l => l.ordem[0]!)), maior = Math.max(...cheias.map(l => l.ordem.at(-1)!));
    // O alisamento passa das pontas, mas não inventa valor negativo onde não há nenhum.
    const de = Math.min(...cheias.map(l => l.ordem[0]! - 2 * l.h)), ate = Math.max(...cheias.map(l => l.ordem.at(-1)! + 2 * l.h));
    const eixo = marcas(de0 ?? (menor >= 0 ? Math.max(0, de) : de), ate0 ?? Math.max(maior, ate), 6), [a, b] = [de0 ?? eixo[0]!, ate0 ?? eixo.at(-1)!], xs = Array.from({ length: PASSOS + 1 }, (_, i) => a + ((b - a) * i) / PASSOS);
    return { eixo: eixo.filter(v => v >= a && v <= b), linhas: cheias.map(l => ({ ...l.s, ordem: l.ordem, xs, d: densidade(l.ordem, xs, l.h), q1: quantil(l.ordem, 0.25), mediana: quantil(l.ordem, 0.5), q3: quantil(l.ordem, 0.75) })) };
  }, [series, bandwidth, de0, ate0]);
  const n = linhas.length, nomes = Math.min(w * 0.42, Math.max(0, ...linhas.map(l => larguraDe(l.label))) + 12), de = de0 ?? eixo[0]!, ate = ate0 ?? eixo.at(-1)!, x = (v: number) => nomes + 1 + ((Math.max(de, Math.min(ate, v)) - de) / (ate - de || 1)) * (w - nomes - 2);
  const alto = rowHeight * overlap, topo = Math.max(12, alto - rowHeight + 6), pico = Math.max(...linhas.flatMap(l => l.d), 1e-9), chao = (i: number) => topo + (i + 1) * rowHeight, h = chao(Math.max(1, n) - 1);
  const medianas = linhas.map(l => l.mediana), menorM = Math.min(...medianas), maiorM = Math.max(...medianas), forca = (m: number) => (tint && maiorM > menorM ? 35 + (65 * (m - menorM)) / (maiorM - menorM) : 70);
  const cada = Math.max(1, Math.ceil((eixo.length * (Math.max(...eixo.map(v => larguraDe(dizer(v)))) + 10)) / Math.max(1, w - nomes)));
  const lida = linhas.find(l => l.id === ativa), i = lida ? linhas.indexOf(lida) : -1, ponto = em ?? lida?.mediana ?? 0, ate_ = lida ? `${numero(0)((lida.ordem.filter(v => v <= ponto + 1e-9).length / lida.ordem.length) * 100)}% até ${dizer(ponto)}` : "";
  const redondo = (v: number) => { const passo = (ate - de) / 100, casas = Math.max(0, Math.ceil(-Math.log10(passo || 1))); return Number(v.toFixed(casas)); };

  const apontar = (event: PointerEvent) => {
    const r = caixa.current!.getBoundingClientRect(), y = event.clientY - r.top, px = event.clientX - r.left, linha = linhas[Math.max(0, Math.min(n - 1, Math.ceil((y - topo) / rowHeight) - 1))]!;
    setPorTecla(false);
    if (y > h + 4) return sair();
    setEm(px < nomes ? null : redondo(de + ((px - nomes) / (w - nomes)) * (ate - de)));
    if (linha.id !== ativa) mudar(linha.id);
  };
  const sair = () => { setEm(null); if (ativa !== null) mudar(null); };
  const teclar = (event: KeyboardEvent) => {
    const passo = (ate - de) / 40, linha = { ArrowDown: i + 1, ArrowUp: i < 0 ? n - 1 : i - 1, Home: 0, End: n - 1 }[event.key], lado = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (event.key === "Escape") { if (ativa !== null) { event.stopPropagation(); sair(); } return; }
    if (linha === undefined && !lado) return;
    event.preventDefault(); setPorTecla(true);
    const nova = linhas[Math.max(0, Math.min(n - 1, linha ?? Math.max(0, i)))]!;
    if (nova.id !== ativa) mudar(nova.id);
    if (lado) setEm(redondo(Math.max(de, Math.min(ate, (em ?? nova.mediana) + (lida ? lado * passo : 0)))));
  };
  return (
    <figure ref={ref} aria-label={label} className={juntar(css.raiz, className)}>
      <div ref={caixa} role="group" aria-roledescription="gráfico de cristas" aria-label={`${label}. As setas para cima e para baixo escolhem uma crista; esquerda e direita percorrem os valores.`} tabIndex={n ? 0 : -1} className={css.area} style={{ height: h + EIXO }}
        onKeyDown={n ? teclar : undefined} onPointerMove={n ? apontar : undefined} onPointerDown={n ? apontar : undefined} onPointerLeave={sair} onBlur={() => { setPorTecla(false); sair(); }}>
        <svg width={w} height={h + EIXO} aria-hidden="true">
          {n ? eixo.map(v => <line key={v} x1={x(v)} x2={x(v)} y1={topo} y2={h} className={css.grade} />) : null}
          {linhas.map((l, k) => {
            const y = chao(k), pontos: Ponto[] = l.xs.map((v, p) => [x(v), y - (l.d[p]! / pico) * alto]), curva = caminho(pontos), fecha = `${curva}L${pontos.at(-1)![0]},${y}L${pontos[0]![0]},${y}Z`;
            return (
              <g key={l.id} className={styles.crista} data-longe={(lida && l !== lida) || undefined} data-ativa={l === lida || undefined} style={{ "--_forca": `${forca(l.mediana)}%` } as CSSProperties}>
                <clipPath id={`${id}${k}`}><path d={fecha} /></clipPath>
                <path d={fecha} className={styles.tapa} /><path d={fecha} className={styles.corpo} />
                <g clipPath={`url(#${id}${k})`}>{l === lida ? <rect x={x(l.q1)} y={0} width={Math.max(1, x(l.q3) - x(l.q1))} height={h} className={styles.miolo} /> : null}<line x1={x(l.mediana)} x2={x(l.mediana)} y1={0} y2={h} className={styles.meio} />{l === lida && em !== null ? <line x1={x(em)} x2={x(em)} y1={0} y2={h} className={styles.mira} /> : null}</g>
                <path d={curva} className={styles.traco} />
              </g>
            );
          })}
        </svg>
        <div aria-hidden="true">
          {linhas.map((l, k) => <span key={l.id} className={styles.nome} data-ativa={l === lida || undefined} style={{ top: chao(k) - rowHeight, height: rowHeight, width: nomes - 8 }}><span>{l.label}</span></span>)}
          {n ? eixo.map((v, k) => (k % cada ? null : <span key={v} className={css.rotulo} data-beira={x(v) > w - 16 ? "fim" : undefined} style={{ top: h + 12, left: x(v) }}>{dizer(v)}</span>)) : null}
        </div>
        {n ? null : <p className={css.vazio}>{emptyLabel}</p>}
        <Dica em={lida ? { x: x(ponto), y: chao(i) + 26 } : null}>{lida ? <><p>{lida.label}</p>{[["Mediana", dizer(lida.mediana)], ["Metade central", `${dizer(lida.q1)} a ${dizer(lida.q3)}`], ["Faixa", `${dizer(lida.ordem[0]!)} a ${dizer(lida.ordem.at(-1)!)}`]].map(([nome, valor]) => <p key={nome} className={dica.linha}><span className={dica.nome}>{nome}</span><span className={dica.valor}>{valor}</span></p>)}<p className={dica.nota}>{ate_}</p></> : null}</Dica>
      </div>
      {tint && maiorM > menorM ? <div className={css.escala} aria-hidden="true"><span>Mediana</span><span>{dizer(menorM)}</span>{[35, 51, 67, 84, 100].map(f => <i key={f} style={{ background: `color-mix(in oklab, var(--pinga-series-1) ${f}%, var(--g-surface))` }} />)}<span>{dizer(maiorM)}</span></div> : null}
      <ParaLeitor titulo={label} resumo={n ? undefined : `${label}. ${emptyLabel}.`} colunas={["Série", "Mediana", "Primeiro quartil", "Terceiro quartil", "Menor", "Maior", "Quantidade"]} linhas={linhas.map(l => [l.label, dizer(l.mediana), dizer(l.q1), dizer(l.q3), dizer(l.ordem[0]!), dizer(l.ordem.at(-1)!), l.ordem.length])}
        aviso={porTecla && lida ? `${lida.label}: mediana ${dizer(lida.mediana)}, metade central ${dizer(lida.q1)} a ${dizer(lida.q3)}, faixa ${dizer(lida.ordem[0]!)} a ${dizer(lida.ordem.at(-1)!)}, ${lida.ordem.length === 1 ? "1 valor" : `${lida.ordem.length} valores`}. ${ate_}` : ""} />
    </figure>
  );
});

export default Ridgeline;
