"use client";

import { forwardRef, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useValor } from "../../ganchos/useValor";
import { Dica, dica } from "../../graficos/Dica";
import { comUnidade, corDaParte, fatia, solto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import styles from "./waffle-chart.module.css";

export interface WaffleCategory { key: string; label: string; value: number; color?: string }
export interface WaffleChartProps {
  data: WaffleCategory[];
  label: string;
  unit?: string;
  formatValue?: (value: number, category: WaffleCategory) => string;
  rows?: number;
  columns?: number;
  /** A categoria com a primeira cor do tema. Sem ela, a primeira da lista; `null`, nenhuma. */
  accentKey?: string | null;
  /** A categoria em destaque. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  legend?: boolean;
  /** Casas da porcentagem. */
  decimals?: number;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

/** A forma também separa as categorias, para quem não distingue as cores. */
const formas = ["cheia", "cheia", "bola", "moldura"];

/** Reparte as células pela parte de cada um. As que sobram do arredondamento vão para quem mais perdeu, e quem existe tem ao menos uma. */
function repartir(valores: number[], celulas: number) {
  const total = valores.reduce((a, b) => a + b, 0);
  if (!total) return valores.map(() => 0);
  const certas = valores.map(v => (v / total) * celulas), dadas = certas.map(Math.floor), resto = celulas - dadas.reduce((a, b) => a + b, 0);
  certas.map((c, i) => i).sort((a, b) => certas[b]! - dadas[b]! - (certas[a]! - dadas[a]!)).slice(0, resto).forEach(i => { dadas[i]!++; });
  valores.forEach((v, i) => { const maior = dadas.indexOf(Math.max(...dadas)); if (v > 0 && !dadas[i] && dadas[maior]! > 1) { dadas[i] = 1; dadas[maior]!--; } });
  return dadas;
}

export const WaffleChart = forwardRef<HTMLElement, Omit<WaffleChartProps, "ref">>(function WaffleChart({ data, label, unit = "", formatValue = solto, rows = 10, columns = 10, accentKey, activeKey, defaultActiveKey = null, onActiveChange, legend = true, decimals = 0, emptyLabel = "Sem dados", className }, ref) {
  const [fixa, mudar] = useValor<string | null>(activeKey, defaultActiveKey, onActiveChange), [celula, setCelula] = useState<number | null>(null), [porTecla, setPorTecla] = useState(false), [naLista, setNaLista] = useState<string | null>(null), grade = useRef<HTMLDivElement>(null);
  const itens = data, primeira = accentKey === undefined ? data[0]?.key : accentKey, outras = data.filter(d => d.key !== primeira);
  const cores = new Map(data.map(d => { const i = d.key === primeira ? 0 : outras.indexOf(d) + 1; return [d.key, { cor: corDaParte(i, d.color), forma: formas[i] ?? "cheia" }]; }));
  const quantas = rows * columns, valores = itens.map(d => Math.max(0, Number.isFinite(d.value) ? d.value : 0)), total = valores.reduce((a, b) => a + b, 0), dadas = repartir(valores, quantas);
  // A conta enche de baixo para cima, coluna por coluna.
  const dono = dadas.flatMap((n, i) => Array<number>(n).fill(i)), naConta = (casa: number) => (casa % columns) * rows + (rows - 1 - Math.floor(casa / columns));
  const lida = celula === null ? null : itens[dono[naConta(celula)]!] ?? null, acesa = lida?.key ?? naLista ?? fixa, valorDe = (d: WaffleCategory) => comUnidade(formatValue(d.value, d), unit), parteDe = (d: WaffleCategory) => fatia(Math.max(0, d.value), total, decimals);

  const apontar = (event: PointerEvent) => {
    const r = event.currentTarget.getBoundingClientRect(), c = Math.floor(((event.clientX - r.left) / r.width) * columns), l = Math.floor(((event.clientY - r.top) / r.height) * rows);
    setPorTecla(false);
    setCelula(c < 0 || l < 0 || c >= columns || l >= rows ? null : l * columns + c);
  };
  const teclar = (event: KeyboardEvent) => {
    if (event.key === "Escape" && celula !== null) { event.stopPropagation(); setCelula(null); return; }
    if ((event.key === "Enter" || event.key === " ") && lida) { event.preventDefault(); mudar(fixa === lida.key ? null : lida.key); return; }
    const agora = celula ?? (rows - 1) * columns, c = agora % columns, l = Math.floor(agora / columns), casa = (conta: number) => (rows - 1 - (conta % rows)) * columns + Math.floor(conta / rows);
    let nova = { ArrowRight: l * columns + Math.min(columns - 1, c + 1), ArrowLeft: l * columns + Math.max(0, c - 1), ArrowDown: Math.min(rows - 1, l + 1) * columns + c, ArrowUp: Math.max(0, l - 1) * columns + c, Home: casa(0), End: casa(quantas - 1) }[event.key];
    if (/^Page(Up|Down)$/.test(event.key)) {
      const vivos = dadas.flatMap((n, i) => (n ? [i] : [])), novo = vivos[Math.max(0, Math.min(vivos.length - 1, vivos.indexOf(dono[naConta(agora)]!) + (event.key === "PageDown" ? 1 : -1)))]!;
      nova = casa(dono.indexOf(novo));
    }
    if (nova === undefined) return;
    event.preventDefault(); setPorTecla(true); setCelula(nova);
  };
  const largura = grade.current?.clientWidth ?? 0, lado = largura / columns;
  return (
    <figure ref={ref} aria-label={label} className={juntar(css.raiz, styles.raiz, className)} data-legenda={legend || undefined}>
      <div className={styles.lados}>
        <div className={styles.quadro}>
          <div ref={grade} role="group" aria-roledescription="gráfico de quadradinhos" tabIndex={total ? 0 : -1} aria-label={`${label}. ${quantas} células. Use as setas para andar entre as células, e Page Up e Page Down para pular entre categorias.`}
            className={juntar(css.area, styles.grid)} style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, aspectRatio: `${columns} / ${rows}` }}
            onKeyDown={total ? teclar : undefined} onPointerMove={total ? apontar : undefined} onPointerDown={total ? apontar : undefined} onPointerLeave={() => setCelula(null)}
            onClick={() => { if (lida) mudar(fixa === lida.key ? null : lida.key); }} onBlur={() => { setPorTecla(false); setCelula(null); }} onFocus={event => { if (total && event.target.matches(":focus-visible")) { setPorTecla(true); setCelula((rows - 1) * columns); } }}>
            {Array.from({ length: quantas }, (_, casa) => { const d = itens[dono[naConta(casa)]!], c = d && cores.get(d.key)!; return <i key={casa} aria-hidden="true" data-forma={c?.forma} data-longe={(acesa !== null && d?.key !== acesa) || undefined} data-alvo={casa === celula || undefined} style={{ "--_cor": c?.cor } as CSSProperties} />; })}
          </div>
          {total ? null : <p className={css.vazio}>{emptyLabel}</p>}
          <Dica lado="cima" em={lida ? { x: ((celula! % columns) + 0.5) * lado, y: (Math.floor(celula! / columns) + 0.5) * lado } : null}>{lida ? <><p className={`${dica.linha} ${styles.nomeDaDica}`}><i aria-hidden="true" data-forma={cores.get(lida.key)!.forma} style={{ "--_cor": cores.get(lida.key)!.cor } as CSSProperties} /><span>{lida.label}</span><span className={dica.valor}>{parteDe(lida)}</span></p><p className={dica.nota}>{valorDe(lida)}</p></> : null}</Dica>
        </div>
        {legend && total ? (
          <ul aria-label={`Categorias de ${label}`} className={styles.legenda}>
            {itens.map(d => <li key={d.key}><button type="button" aria-pressed={fixa === d.key} data-acesa={acesa === d.key || undefined} data-longe={(acesa !== null && acesa !== d.key) || undefined} onClick={() => mudar(fixa === d.key ? null : d.key)} onPointerEnter={event => { if (event.pointerType === "mouse") setNaLista(d.key); }} onPointerLeave={() => setNaLista(null)}><i aria-hidden="true" data-forma={cores.get(d.key)!.forma} style={{ "--_cor": cores.get(d.key)!.cor } as CSSProperties} /><span>{d.label}</span><strong>{parteDe(d)}</strong></button></li>)}
          </ul>
        ) : null}
      </div>
      <ParaLeitor titulo={label} resumo={total ? `${label}. ${itens.map(d => `${d.label} ${parteDe(d)}`).join(", ")}.` : `${label}. ${emptyLabel}.`} colunas={["Categoria", "Valor", "Parte", "Células"]} linhas={total ? itens.map((d, i) => [d.label, valorDe(d), parteDe(d), dadas[i]]) : []} aviso={porTecla && lida ? `${lida.label}, ${parteDe(lida)}, ${valorDe(lida)}` : ""} />
    </figure>
  );
});

export default WaffleChart;
