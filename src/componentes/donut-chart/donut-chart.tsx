"use client";

import { forwardRef, useRef, useState, type CSSProperties, type Ref } from "react";
import { useValor } from "../../ganchos/useValor";
import { comUnidade, corDaParte, fatia, solto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import { Numero } from "../../pecas/Numero";
import { andar } from "../../pecas/setas";
import { fatiaDoAnel } from "./arco";
import styles from "./donut-chart.module.css";

export interface DonutChartDatum { key: string; label: string; value: number; color?: string }
export interface DonutChartProps {
  data: DonutChartDatum[];
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  totalLabel?: string;
  size?: number;
  thickness?: number;
  /** Partes menores que isto, de 0 a 1, viram uma só. */
  groupBelow?: number;
  /** Com mais partes que isto, as menores se juntam. */
  maxSegments?: number;
  otherLabel?: string;
  /** A parte em destaque. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  hiddenKeys?: string[];
  defaultHiddenKeys?: string[];
  onHiddenKeysChange?: (keys: string[]) => void;
  /** O que um clique na legenda faz: esconde a parte ou a destaca. */
  legendAction?: "toggle" | "select";
  legend?: boolean;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const OUTROS = "__other", VOLTA = Math.PI * 2;
interface Parte { key: string; label: string; valor: number; cor: string; junta: DonutChartDatum[] }
const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });

export const DonutChart = forwardRef<HTMLElement, Omit<DonutChartProps, "ref">>(function DonutChart({ data, label, unit = "", formatValue = solto, totalLabel = "Total", size = 208, thickness = 24, groupBelow = 0.04, maxSegments = 6, otherLabel = "Outros", activeKey, defaultActiveKey = null, onActiveChange, hiddenKeys, defaultHiddenKeys = [], onHiddenKeysChange, legendAction = "toggle", legend = true, emptyLabel = "Ainda sem dados", className }, ref) {
  const [fixa, mudarFixa] = useValor<string | null>(activeKey, defaultActiveKey, onActiveChange), [ocultas, mudarOcultas] = useValor(hiddenKeys, defaultHiddenKeys, onHiddenKeysChange), [passando, setPassando] = useState<string | null>(null), legenda = useRef<HTMLUListElement>(null), [aviso, setAviso] = useState("");
  const vale = (d: DonutChartDatum) => Math.max(0, Number.isFinite(d.value) ? d.value : 0), tudo = data.reduce((a, d) => a + vale(d), 0);
  // Quem se junta é decidido pelo todo, para nada trocar de lugar quando uma parte se esconde. Uma sozinha não vira "Outros".
  const porTamanho = [...data].sort((a, b) => vale(b) - vale(a)), excesso = data.length > maxSegments ? porTamanho.slice(Math.max(1, maxSegments - 1)) : [], pequenas = tudo ? data.filter(d => excesso.includes(d) || vale(d) / tudo < groupBelow) : [], juntas = pequenas.length > 1 ? pequenas : [];
  const partes: Parte[] = data.map((d, i) => ({ key: d.key, label: d.label, valor: vale(d), cor: corDaParte(i, d.color), junta: [] as DonutChartDatum[] })).filter(p => !juntas.some(j => j.key === p.key));
  if (juntas.length) partes.push({ key: OUTROS, label: otherLabel, valor: juntas.reduce((a, d) => a + vale(d), 0), cor: "color-mix(in oklab, var(--g-text) 38%, var(--g-surface))", junta: juntas });
  const vistas = partes.filter(p => !ocultas.includes(p.key)), total = vistas.reduce((a, p) => a + p.valor, 0), acesa = vistas.find(p => p.key === (passando ?? fixa) && p.valor > 0), dizer = (v: number) => comUnidade(formatValue(v), unit);
  const fora = size / 2 - 6, dentro = fora - thickness, comEspaco = vistas.filter(p => p.valor > 0);
  let angulo = 0;
  const nome = (p: Parte) => (ocultas.includes(p.key) ? `${p.label}, oculto` : `${p.label}, ${dizer(p.valor)}, ${fatia(p.valor, total)}${p.junta.length ? `. Inclui ${p.junta.map(j => j.label).join(", ")}` : ""}`);
  const clicar = (p: Parte) => {
    if (legendAction === "select") { mudarFixa(fixa === p.key ? null : p.key); return; }
    const some = !ocultas.includes(p.key), resto = total + (some ? -p.valor : p.valor);
    mudarOcultas(some ? [...ocultas, p.key] : ocultas.filter(k => k !== p.key));
    setPassando(null);
    setAviso(`${p.label} ${some ? "fora do" : "de volta ao"} gráfico. ${totalLabel} ${dizer(resto)}`);
  };
  return (
    <figure ref={ref} aria-label={label} className={juntar(css.raiz, styles.raiz, className)} data-legenda={(legend && partes.length > 0) || undefined}>
      <div className={styles.lados}>
        <div className={styles.anel} style={{ width: size }}>
          <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} aria-hidden="true" onPointerLeave={() => setPassando(null)}>
            {total ? null : <circle r={(fora + dentro) / 2} strokeWidth={thickness} className={styles.trilho} />}
            {comEspaco.map(p => {
              const de = angulo, ate = (angulo += (p.valor / total) * VOLTA), comum = { style: { "--_cor": p.cor } as CSSProperties, "data-longe": (acesa && p !== acesa) || undefined, onPointerEnter: () => setPassando(p.key), onClick: () => { if (legendAction === "select") clicar(p); } };
              return comEspaco.length === 1 ? <circle key={p.key} r={(fora + dentro) / 2} strokeWidth={thickness} className={styles.inteira} {...comum} /> : <path key={p.key} d={fatiaDoAnel(de, ate, fora - 2, dentro + 2, 7)} className={styles.parte} {...comum} />;
            })}
          </svg>
          <div aria-hidden="true" className={styles.centro} style={{ maxWidth: 2 * dentro - 12 }}>
            {total ? <><span>{acesa?.label ?? totalLabel}</span><strong><Numero texto={formatValue(acesa?.valor ?? total)} valor={acesa?.valor ?? total} /></strong>{acesa ? <small>{fatia(acesa.valor, total)} de {totalLabel.toLowerCase()}</small> : unit ? <small>{unit}</small> : null}</> : <span>{emptyLabel}</span>}
          </div>
        </div>
        {legend && partes.length ? (
          <ul ref={legenda} aria-label={`${label}, segmentos. Pressione um segmento para ${legendAction === "select" ? "destacar" : "mostrar ou ocultar"}`} className={styles.legenda} onKeyDown={event => { if (/^(Arrow|Home$|End$)/.test(event.key)) andar(event, legenda.current!.querySelectorAll("button")); }}>
            {partes.map(p => {
              const oculta = ocultas.includes(p.key);
              return <li key={p.key}><button type="button" aria-label={nome(p)} aria-pressed={legendAction === "select" ? fixa === p.key : !oculta} data-oculta={oculta || undefined} data-acesa={p === acesa || undefined} onClick={() => clicar(p)} onPointerEnter={event => { if (event.pointerType === "mouse" && !oculta) setPassando(p.key); }} onPointerLeave={() => setPassando(null)}><i aria-hidden="true" style={{ "--_cor": p.cor } as CSSProperties} /><span>{p.label}{p.junta.length ? <small>{lista.format(p.junta.map(j => j.label))}</small> : null}</span><em aria-hidden="true">{formatValue(p.valor)}</em><strong aria-hidden="true">{oculta ? "–" : fatia(p.valor, total)}</strong></button></li>;
            })}
          </ul>
        ) : null}
      </div>
      <ParaLeitor titulo={label} resumo={tudo ? `${label}. ${totalLabel} ${dizer(total)}. ${vistas.map(p => `${nome(p)}.`).join(" ")}` : `${label}. ${emptyLabel}.`} colunas={["Segmento", "Valor", "Parte"]} linhas={tudo ? data.map(d => [juntas.includes(d) ? `${d.label} (${otherLabel})` : d.label, dizer(d.value), fatia(vale(d), tudo)]) : []} aviso={aviso} />
    </figure>
  );
});

export default DonutChart;
