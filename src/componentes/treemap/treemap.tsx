"use client";

import { forwardRef, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useLargura } from "../../ganchos/useLargura";
import { useValor } from "../../ganchos/useValor";
import { Dica, dica } from "../../graficos/Dica";
import { corDaParte, fatia, solto } from "../../graficos/escala";
import css from "../../graficos/grafico.module.css";
import { ParaLeitor } from "../../graficos/ParaLeitor";
import { juntar } from "../../pecas/aparencia";
import { repartir, type Caixa } from "./blocos";
import styles from "./treemap.module.css";

export interface TreemapNode {
  id: string;
  label: string;
  /** Só nas pontas: o de um grupo é a soma do que há nele. */
  value?: number;
  /** Uma segunda medida, que escurece ou clareia o bloco. */
  color?: number;
  children?: TreemapNode[];
}
export interface TreemapProps {
  data: TreemapNode;
  label: string;
  formatValue?: (value: number) => string;
  /** O nome da medida da cor. */
  colorLabel?: string;
  formatColor?: (value: number) => string;
  /** Sem ele, do menor ao maior valor que houver. */
  colorDomain?: [number, number];
  /** O `id` do grupo aberto. */
  focus?: string;
  defaultFocus?: string;
  onFocusChange?: (id: string) => void;
  height?: number;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

interface No { id: string; label: string; valor: number; cor?: number; filhos: No[]; pai: No | null; /** A posição do grupo do primeiro nível, que dá a cor. */ ramo: number }
interface Bloco extends Caixa { no: No; alto: boolean }

const CABECA = 24, VAO = 2;

function montar(d: TreemapNode, pai: No | null = null, ramo = 0): No {
  const no: No = { id: d.id, label: d.label, cor: d.color, pai, ramo, valor: 0, filhos: [] };
  no.filhos = (d.children ?? []).map((f, i) => montar(f, no, pai ? ramo : i));
  no.valor = no.filhos.length ? no.filhos.reduce((a, f) => a + f.valor, 0) : Math.max(0, Number.isFinite(d.value) ? d.value! : 0);
  return no;
}
const todos = (no: No): No[] => [...no.filhos.flatMap(todos), no];
const dentro = (no: No, caixa: Caixa) => { const filhos = no.filhos.filter(f => f.valor > 0).sort((a, b) => b.valor - a.valor); return repartir(filhos.map(f => f.valor), caixa).map((c, i) => ({ no: filhos[i]!, x: c.x + VAO / 2, y: c.y + VAO / 2, w: Math.max(0, c.w - VAO), h: Math.max(0, c.h - VAO) })); };
/** Dois níveis por vez: os grupos e, dentro de cada um, os blocos dele. */
function dispor(foco: No, w: number, h: number): Bloco[] {
  return dentro(foco, { x: 0, y: 0, w, h }).flatMap(b => {
    const cabe = b.no.filhos.length && b.w > 40 && b.h > CABECA + 20;
    return [{ ...b, alto: true }, ...(cabe ? dentro(b.no, { x: b.x + 3, y: b.y + CABECA - 1, w: b.w - 6, h: b.h - CABECA - 2 }).map(c => ({ ...c, alto: false })) : [])];
  });
}

export const Treemap = forwardRef<HTMLElement, Omit<TreemapProps, "ref">>(function Treemap({ data, label, formatValue = solto, colorLabel, formatColor = solto, colorDomain, focus, defaultFocus, onFocusChange, height = 420, emptyLabel = "Ainda sem dados", className }, ref) {
  const caixa = useRef<HTMLDivElement>(null), w = useLargura(caixa) || 480, raiz = useMemo(() => montar(data), [data]), nos = useMemo(() => todos(raiz), [raiz]);
  const [focoId, mudarFoco] = useValor(focus, defaultFocus ?? data.id, onFocusChange), foco = nos.find(n => n.id === focoId && n.filhos.length) ?? raiz;
  const [ativo, setAtivo] = useState<{ id: string; x: number; y: number } | null>(null), [porTecla, setPorTecla] = useState(false);
  const blocos = useMemo(() => dispor(foco, w, height), [foco, w, height]), altos = blocos.filter(b => b.alto), aceso = blocos.find(b => b.no.id === ativo?.id), no = aceso?.no;
  const medidas = nos.flatMap(n => (n.cor === undefined ? [] : [n.cor])), [de, ate] = colorDomain ?? [Math.min(...medidas), Math.max(...medidas)], temEscala = medidas.length > 0;
  /** De 14% a 62% da cor do ramo, conforme a segunda medida. Sem ela, todos iguais. */
  const forca = (n: No) => (n.cor === undefined || !temEscala ? 34 : 14 + 48 * Math.max(0, Math.min(1, ate === de ? 0.5 : (n.cor - de) / (ate - de))));
  const caminho: No[] = []; for (let n: No | null = foco; n; n = n.pai) caminho.unshift(n);
  const parte = (n: No) => (n.pai ? fatia(n.valor, n.pai.valor, 1) : "100%");

  const abrir = (alvo: No, aceso?: string) => {
    if (!alvo.filhos.length || alvo === foco) return;
    mudarFoco(alvo.id);
    const novo = aceso ? dispor(alvo, w, height).find(b => b.no.id === aceso) : undefined;
    setAtivo(novo ? { id: novo.no.id, x: novo.x + novo.w / 2, y: novo.y + novo.h / 2 } : null);
  };
  const achar = (event: { clientX: number; clientY: number }) => {
    const r = caixa.current!.getBoundingClientRect(), x = event.clientX - r.left, y = event.clientY - r.top;
    return { x, y, bloco: blocos.findLast(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) };
  };
  const apontar = (event: PointerEvent) => { const { x, y, bloco } = achar(event); setPorTecla(false); setAtivo(bloco ? { id: bloco.no.id, x, y } : null); };
  const teclar = (event: KeyboardEvent) => {
    const agora = altos.find(b => b.no.id === ativo?.id) ?? altos.find(b => b.no === no?.pai), ir = (b?: Bloco) => { if (b) { setPorTecla(true); setAtivo({ id: b.no.id, x: b.x + b.w / 2, y: b.y + Math.min(b.h / 2, 60) }); } };
    if (event.key === "Escape") { if (foco.pai) { event.preventDefault(); event.stopPropagation(); setPorTecla(true); abrir(foco.pai, foco.id); } else if (ativo) { event.stopPropagation(); setAtivo(null); } return; }
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (agora?.no.filhos.length) { setPorTecla(true); abrir(agora.no, [...agora.no.filhos].sort((a, b) => b.valor - a.valor)[0]?.id); } return; }
    const rumo = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
    if (event.key === "Home" || event.key === "End" || (rumo && !agora)) { event.preventDefault(); ir(event.key === "End" ? altos.at(-1) : altos[0]); return; }
    if (!rumo) return;
    event.preventDefault();
    const [dx, dy] = rumo as [number, number], c = agora!, meio = (b: Bloco) => [b.x + b.w / 2, b.y + b.h / 2] as const, [cx, cy] = meio(c);
    // O vizinho mais perto daquele lado; o desvio para os lados pesa mais que a distância.
    const lados = altos.filter(b => b !== c && (dx ? (dx > 0 ? b.x >= c.x + c.w - 1 : b.x + b.w <= c.x + 1) : dy > 0 ? b.y >= c.y + c.h - 1 : b.y + b.h <= c.y + 1));
    const custo = (b: Bloco) => { const [x, y] = meio(b); return dx ? Math.abs(x - cx) + 3 * Math.abs(y - cy) : Math.abs(y - cy) + 3 * Math.abs(x - cx); };
    ir(lados.sort((a, b) => custo(a) - custo(b))[0]);
  };
  const linhaDe = (n: No): string[] => (n.pai && n.pai !== raiz ? [...linhaDe(n.pai), n.label] : [n.label]);
  const lido = no ? [...caminho.slice(1).map(n => n.label), ...(no.pai !== foco && no.pai ? [no.pai.label] : []), no.label].join(", ") : "";
  return (
    <figure ref={ref} aria-label={label} className={juntar(css.raiz, className)}>
      <div className={styles.topo}>
        <nav aria-label={`Caminho em ${label}`}><ol>{caminho.map(n => <li key={n.id}>{n === foco ? <span aria-current="location">{n.label}</span> : <button type="button" onClick={() => abrir(n)}>{n.label}</button>}</li>)}</ol></nav>
        <p>{formatValue(foco.valor)}</p>
      </div>
      <div ref={caixa} role="group" aria-roledescription="treemap" aria-label={`${label}, ${foco.label}. As setas andam entre os blocos, Enter aproxima, Esc afasta.`} tabIndex={blocos.length ? 0 : -1} className={css.area} style={{ height }}
        onKeyDown={teclar} onPointerMove={apontar} onPointerDown={apontar} onPointerLeave={() => setAtivo(null)} onBlur={() => { setPorTecla(false); setAtivo(null); }}
        onClick={event => { const b = achar(event).bloco; if (b) abrir(b.no.filhos.length ? b.no : b.no.pai ?? foco); }}>
        {blocos.map(b => (
          <div key={b.no.id} aria-hidden="true" className={styles.bloco} data-grupo={(b.alto && b.no.filhos.length > 0) || undefined} data-aceso={b.no.id === ativo?.id || undefined} data-abre={b.no.filhos.length > 0 || (b.no.pai && b.no.pai !== foco) ? "" : undefined}
            style={{ left: b.x, top: b.y, width: b.w, height: b.h, "--_cor": corDaParte(b.no.ramo), "--_forca": `${forca(b.no)}%` } as CSSProperties}>
            {b.w > 44 && b.h > 20 ? <p><span>{b.no.label}</span>{b.no.filhos.length ? b.w > 110 && <small>{formatValue(b.no.valor)}</small> : b.h > 40 && <small>{formatValue(b.no.valor)}</small>}</p> : null}
          </div>
        ))}
        {blocos.length ? null : <p className={css.vazio}>{emptyLabel}</p>}
        <Dica em={no && ativo ? ativo : null}>{no ? <>{no.pai ? <p className={dica.nota}>{no.pai.label}</p> : null}<p className={dica.linha}><span>{no.label}</span><span className={dica.valor}>{formatValue(no.valor)}</span></p>{no.pai ? <p className={dica.nota}>{parte(no)} de {no.pai.label}</p> : null}{no.cor === undefined ? null : <p className={dica.nota}>{colorLabel ? `${colorLabel} ` : ""}{formatColor(no.cor)}</p>}</> : null}</Dica>
      </div>
      {temEscala ? <div className={css.escala} data-inicio="" aria-hidden="true"><span>{colorLabel}</span><span>{formatColor(de)}</span>{[14, 26, 38, 50, 62].map(f => <i key={f} style={{ background: `color-mix(in oklab, var(--g-text) ${f}%, var(--g-surface))` }} />)}<span>{formatColor(ate)}</span></div> : null}
      <ParaLeitor titulo={label} colunas={["Caminho", "Valor", "Parte do grupo", ...(temEscala ? [colorLabel ?? "Cor"] : [])]} linhas={nos.filter(n => n.pai).map(n => [linhaDe(n).join(" / "), formatValue(n.valor), parte(n), ...(temEscala ? [n.cor === undefined ? "" : formatColor(n.cor)] : [])])}
        aviso={porTecla && no ? `${lido}, ${formatValue(no.valor)}, ${parte(no)} de ${no.pai?.label ?? label}${no.cor === undefined ? "" : `, ${colorLabel ?? ""} ${formatColor(no.cor)}`}` : `${foco.label}, ${formatValue(foco.valor)}`} />
    </figure>
  );
});

export default Treemap;
