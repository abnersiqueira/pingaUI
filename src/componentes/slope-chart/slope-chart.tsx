"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { forwardRef, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { useValor } from "../../ganchos/useValor";
import { Dica, dica } from "../../graficos/Dica";
import { larguraDe, solto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import styles from "./slope-chart.module.css";

export interface SlopeItem { key: string; label: string; start: number; end: number }
export interface SlopeChartProps {
  data: SlopeItem[];
  label: string;
  /** O nome dos dois momentos. */
  startLabel: string;
  endLabel: string;
  formatValue?: (value: number) => string;
  /** O que aparece ao lado do valor final. */
  formatChange?: (change: number, item: SlopeItem) => string;
  height?: number;
  /** Sem ele, o item que mais mudou. `null` não destaca nenhum. */
  highlightKey?: string | null;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Mostra a posição nova de quem trocou de lugar. */
  ranks?: boolean;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const TOPO = 32, VAO = 22;
const comSinal = (v: number) => `${v > 0 ? "+" : ""}${solto(v)}`;

/** Empurra os textos que ficariam um sobre o outro, o mínimo possível e sem sair de `ate`. */
function afastar(ys: number[], de: number, ate: number) {
  const ordem = ys.map((_, i) => i).sort((a, b) => ys[a]! - ys[b]! || a - b), novo = [...ys];
  ordem.forEach((i, k) => { novo[i] = Math.max(ys[i]!, k ? novo[ordem[k - 1]!]! + VAO : de); });
  for (let k = ordem.length - 1, teto = ate; k >= 0; k--) { const i = ordem[k]!; novo[i] = Math.min(novo[i]!, teto); teto = novo[i]! - VAO; }
  return novo;
}
const posicoes = (valores: number[]) => valores.map(v => 1 + valores.filter(o => o > v).length);

export const SlopeChart = forwardRef<HTMLElement, Omit<SlopeChartProps, "ref">>(function SlopeChart({ data, label, startLabel, endLabel, formatValue = solto, formatChange = comSinal, height, highlightKey, activeKey, onActiveChange, ranks = true, emptyLabel = "Sem dados", className }, ref) {
  const caixa = useRef<HTMLDivElement>(null), w = useLargura(caixa) || 480, n = data.length, h = Math.max(height ?? Math.max(200, n * 32), n * VAO);
  const [ativa, mudar] = useValor<string | null>(activeKey, null, onActiveChange), [porTecla, setPorTecla] = useState(false);
  const antes = posicoes(data.map(d => d.start)), depois = posicoes(data.map(d => d.end)), menor = Math.min(...data.flatMap(d => [d.start, d.end])), maior = Math.max(...data.flatMap(d => [d.start, d.end]));
  const y = (v: number) => TOPO + 14 + (maior === menor ? 0.5 : (maior - v) / (maior - menor)) * (h - 28), base = [TOPO + 14, TOPO + h - 14] as const;
  const linhas = data.map((d, i) => { const muda = d.end - d.start, subiu = antes[i]! - depois[i]!; return { ...d, i, muda, subiu, de: y(d.start), ate: y(d.end), variacao: formatChange(muda, d) }; });
  const naEsquerda = afastar(linhas.map(l => l.de), ...base), naDireita = afastar(linhas.map(l => l.ate), ...base), ordem = [...linhas].sort((a, b) => b.end - a.end || a.i - b.i);
  const x1 = Math.min(w * 0.42, Math.max(56, ...linhas.map(l => larguraDe(l.label + formatValue(l.start)) + 26))), x2 = Math.max(x1 + 40, w - Math.min(w * 0.4, Math.max(56, ...linhas.map(l => larguraDe(formatValue(l.end) + l.variacao) + 26 + (ranks && l.subiu ? 32 : 0)))));
  const destaque = highlightKey !== undefined ? highlightKey : linhas.reduce<(typeof linhas)[number] | null>((a, l) => (l.muda && (!a || Math.abs(l.muda) > Math.abs(a.muda)) ? l : a), null)?.key;
  const lida = linhas.find(l => l.key === ativa), trocou = lida && ranks && lida.subiu ? `, ${lida.subiu > 0 ? "subiu" : "desceu"} ${Math.abs(lida.subiu)}, para a posição ${depois[lida.i]}` : "";

  const apontar = (event: PointerEvent) => {
    const r = caixa.current!.getBoundingClientRect(), px = Math.max(0, Math.min(1, (event.clientX - r.left - x1) / (x2 - x1))), py = event.clientY - r.top;
    // Fora das linhas, vale o texto: ele pode ter sido empurrado.
    const em = (l: (typeof linhas)[number]) => (px <= 0 ? naEsquerda[l.i]! : px >= 1 ? naDireita[l.i]! : l.de + (l.ate - l.de) * px);
    const perto = linhas.reduce((a, l) => (Math.abs(em(l) - py) < Math.abs(em(a) - py) ? l : a));
    setPorTecla(false);
    const nova = Math.abs(em(perto) - py) < 28 ? perto.key : null;
    if (nova !== ativa) mudar(nova);
  };
  const sair = () => { if (ativa !== null) mudar(null); };
  const teclar = (event: KeyboardEvent) => {
    const agora = ordem.findIndex(l => l.key === ativa), alvo = { ArrowDown: agora + 1, ArrowRight: agora + 1, ArrowUp: agora - 1, ArrowLeft: agora - 1, Home: 0, End: n - 1 }[event.key];
    if (alvo !== undefined) { event.preventDefault(); setPorTecla(true); const nova = ordem[Math.max(0, Math.min(n - 1, alvo))]!.key; if (nova !== ativa) mudar(nova); } else if (event.key === "Escape" && ativa !== null) { event.stopPropagation(); mudar(null); }
  };
  return (
    <figure ref={ref} aria-label={label} className={juntar(css.raiz, className)}>
      <div ref={caixa} role="group" aria-roledescription="gráfico de inclinação" aria-label={`${label}. Use as setas para cima e para baixo para percorrer os itens na ordem de ${endLabel}.`} tabIndex={n ? 0 : -1} className={juntar(css.area, styles.area)} style={{ height: TOPO + h }}
        onKeyDown={teclar} onPointerMove={n ? apontar : undefined} onPointerDown={n ? apontar : undefined} onPointerLeave={sair} onBlur={() => { setPorTecla(false); sair(); }}
        onFocus={event => { if (n && event.target.matches(":focus-visible")) { setPorTecla(true); mudar(ordem[0]!.key); } }}>
        <span aria-hidden="true" className={styles.momento} style={{ left: x1 }}>{startLabel}</span><span aria-hidden="true" className={styles.momento} style={{ left: x2 }}>{endLabel}</span>
        <svg width={w} height={TOPO + h} aria-hidden="true">
          {[x1, x2].map(x => <line key={x} x1={x} x2={x} y1={TOPO} y2={TOPO + h} className={css.grade} />)}
          {linhas.map(l => (
            <g key={l.key} className={styles.linha} data-destaque={l.key === destaque || undefined} data-ativa={l.key === ativa || undefined} data-longe={(lida && l !== lida) || undefined}>
              <path d={`M${x1 - 7},${naEsquerda[l.i]}L${x1},${l.de}M${x2},${l.ate}L${x2 + 7},${naDireita[l.i]}`} className={styles.fio} />
              <line x1={x1} y1={l.de} x2={x2} y2={l.ate} /><circle cx={x1} cy={l.de} r={3.5} /><circle cx={x2} cy={l.ate} r={3.5} />
            </g>
          ))}
        </svg>
        {linhas.map(l => (
          <div key={l.key} aria-hidden="true" className={styles.textos} data-destaque={l.key === destaque || undefined} data-ativa={l.key === ativa || undefined} data-longe={(lida && l !== lida) || undefined}>
            <span className={styles.antes} style={{ top: naEsquerda[l.i], right: w - x1 + 10, maxWidth: x1 - 10 }}><em>{l.label}</em><strong>{formatValue(l.start)}</strong></span>
            <span className={styles.depois} style={{ top: naDireita[l.i], left: x2 + 10 }}><strong>{formatValue(l.end)}</strong><small>{l.variacao}</small>{ranks && l.subiu ? <small>{l.subiu > 0 ? <ArrowUp {...traco} size={11} /> : <ArrowDown {...traco} size={11} />}{depois[l.i]}º</small> : null}</span>
          </div>
        ))}
        {n ? null : <p className={css.vazio}>{emptyLabel}</p>}
        <Dica lado="baixo" em={lida ? { x: (x1 + x2) / 2, y: (lida.de + lida.ate) / 2 } : null}>{lida ? <><p>{lida.label}</p><p className={dica.linha}><span className={dica.nome}>{startLabel}</span><span className={dica.valor}>{formatValue(lida.start)}</span></p><p className={dica.linha}><span className={dica.nome}>{endLabel}</span><span className={dica.valor}>{formatValue(lida.end)}</span></p><p className={dica.nota}>{lida.variacao}{trocou}</p></> : null}</Dica>
      </div>
      <ParaLeitor titulo={label} resumo={n ? `${label}, ${startLabel} a ${endLabel}. ${linhas.map(l => `${l.label} ${formatValue(l.start)} para ${formatValue(l.end)}`).join(", ")}.` : `${label}. ${emptyLabel}.`} colunas={["Item", startLabel, endLabel, "Variação", "Posição"]}
        linhas={linhas.map(l => [l.label, formatValue(l.start), formatValue(l.end), l.variacao, l.subiu ? `${antes[l.i]} a ${depois[l.i]}` : depois[l.i]])} aviso={porTecla && lida ? `${lida.label}, ${startLabel} ${formatValue(lida.start)}, ${endLabel} ${formatValue(lida.end)}, ${lida.variacao}${trocou}` : ""} />
    </figure>
  );
});

export default SlopeChart;
