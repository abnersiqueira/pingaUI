"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { caminho, maisPerto, solto, type Ponto } from "../../graficos/escala";
import tom from "../../pecas/tom.module.css";
import styles from "./sparkline.module.css";

export interface SparklineProps {
  data: number[];
  label: string;
  /** Já formatado. Sem ele, o último ponto. */
  value?: string;
  /** Já formatada, como `+12%`. */
  change?: string;
  tone?: "accent" | "success" | "warning" | "danger";
  /** Com `height`, dá a proporção: a linha ocupa a largura que tiver. */
  width?: number;
  height?: number;
  /** O nome de cada ponto, para a leitura. */
  labels?: string[];
  formatValue?: (value: number, index: number) => string;
  area?: boolean;
  /** O ponteiro e as setas leem ponto a ponto. */
  interactive?: boolean;
  caption?: boolean;
}

export function Sparkline({ data, label, value, change, tone = "accent", width = 160, height = 52, labels, formatValue = solto, area = true, interactive = true, caption = true }: SparklineProps) {
  const id = useId(), caixa = useRef<HTMLDivElement>(null), medida = useLargura(caixa), w = medida || width, h = (w * height) / width, n = data.length, fim = n - 1;
  const [ativo, setAtivo] = useState<number | null>(null), i = ativo === null ? null : Math.min(ativo, fim), le = interactive && n > 1;
  // Sem variação, a linha passa pelo meio.
  const menor = Math.min(...data), maior = Math.max(...data), y = (v: number) => (maior === menor ? h / 2 : 4 + (1 - (v - menor) / (maior - menor)) * (h - 8));
  const pontos: Ponto[] = n === 1 ? [[0, y(data[0]!)], [w, y(data[0]!)]] : data.map((v, k) => [(k / fim) * w, y(v)]), linha = caminho(pontos);
  const nome = (k: number) => labels?.[k] ?? (k === fim ? "Último" : `Ponto ${k + 1} de ${n}`), valor = value ?? (n ? formatValue(data[fim]!, fim) : "Sem dados");
  const mostra = le && i !== null ? pontos[i]! : null, ponta = n ? mostra ?? pontos.at(-1)! : null;
  const teclar = (event: KeyboardEvent) => {
    const agora = i ?? fim, alvo = { ArrowRight: agora + 1, ArrowUp: agora + 1, ArrowLeft: agora - 1, ArrowDown: agora - 1, Home: 0, End: fim }[event.key];
    if (alvo !== undefined) { event.preventDefault(); setAtivo(Math.max(0, Math.min(fim, alvo))); } else if (event.key === "Escape") setAtivo(null);
  };
  const apontar = (event: PointerEvent) => { const r = event.currentTarget.getBoundingClientRect(); setAtivo(maisPerto(event.clientX - r.left, n, 0, r.width)); };
  return (
    <figure className={`${tom.tom} ${styles.raiz}`} data-tone={tone} aria-label={[`${label}: ${valor}`, change].filter(Boolean).join(". ")}>
      {caption ? <figcaption aria-hidden="true"><span>{label}</span><strong>{mostra ? formatValue(data[i!]!, i!) : valor}</strong>{mostra ? <small data-lendo="">{nome(i!)}</small> : change ? <small>{change}</small> : null}</figcaption> : null}
      <div ref={caixa} className={styles.area} style={{ aspectRatio: `${width} / ${height}` }} {...(le ? { role: "slider", tabIndex: 0, "aria-label": `${label}, explorar valores`, "aria-valuemin": 1, "aria-valuemax": n, "aria-valuenow": (i ?? fim) + 1, "aria-valuetext": `${nome(i ?? fim)}: ${formatValue(data[i ?? fim]!, i ?? fim)}`, onKeyDown: teclar, onPointerMove: apontar, onPointerDown: apontar, onPointerLeave: () => setAtivo(null), onPointerCancel: () => setAtivo(null), onBlur: () => setAtivo(null) } : {})}>
        {n ? (
          <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
            <defs><clipPath id={id}><rect x={-6} y={-6} width={(mostra ? mostra[0] : w) + (mostra ? 6 : 12)} height={h + 12} /></clipPath></defs>
            {mostra ? <><path d={linha} className={styles.resto} /><path d={`M${mostra[0]},0V${h}`} className={styles.guia} /></> : null}
            <g clipPath={`url(#${id})`}>{area ? <path d={`${linha}L${w},${h}L0,${h}Z`} className={styles.fundo} /> : null}<path d={linha} className={styles.linha} /></g>
            <circle cx={ponta![0]} cy={ponta![1]} r={3.5} className={styles.ponto} />
          </svg>
        ) : null}
      </div>
    </figure>
  );
}

export default Sparkline;
