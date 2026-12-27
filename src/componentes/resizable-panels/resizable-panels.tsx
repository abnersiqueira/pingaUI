"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, Fragment, isValidElement, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { inerte } from "../../lib/inerte";
import { juntar } from "../../pecas/aparencia";
import { arrastar } from "../../pecas/arrastar";
import { traco } from "../../pecas/icone";
import styles from "./resizable-panels.module.css";

export interface ResizablePanelProps {
  id: string;
  label: string;
  /** Parte da largura, em relação aos outros painéis. */
  defaultSize: number;
  /** Largura mínima, em px. */
  minSize?: number;
  /** Largura máxima, em px. */
  maxSize?: number;
  /** Fecha quando a divisória passa da metade do mínimo, ou com Enter. */
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  className?: string;
  children?: ReactNode;
}
export interface ResizablePanelsProps {
  label?: string;
  /** Só `ResizablePanel`. */
  children: ReactNode;
  /** A porcentagem de cada painel, a cada mudança. */
  onLayoutChange?: (sizes: number[]) => void;
  className?: string;
}

/** As propriedades são lidas por `ResizablePanels`, que desenha o painel. */
export function ResizablePanel({ children }: ResizablePanelProps) { return <>{children}</>; }

interface Divisao { partes: number[]; fechados: boolean[] }
/** O espaço de quem fechou fica com o vizinho, e volta dele. */
function repartir({ partes, fechados }: Divisao) {
  const largura = partes.map((p, i) => (fechados[i] ? 0 : p));
  fechados.forEach((fechado, i) => {
    if (!fechado) return;
    for (let passo = 1; passo < partes.length; passo++) for (const v of [i + passo, i - passo]) if (fechados[v] === false) { largura[v]! += partes[i]!; return; }
  });
  return largura;
}

export function ResizablePanels({ label, children, onLayoutChange, className }: ResizablePanelsProps) {
  const paineis = Children.toArray(children).filter((c): c is ReactElement<ResizablePanelProps> => isValidElement(c)).map(c => c.props), fila = useRef<HTMLDivElement>(null);
  const inicio = (): Divisao => { const soma = paineis.reduce((s, p) => s + p.defaultSize, 0) || 1; return { partes: paineis.map(p => (p.defaultSize / soma) * 100), fechados: paineis.map(p => !!p.collapsible && !!p.defaultCollapsed) }; };
  const [guardada, setDivisao] = useState(inicio), [puxando, setPuxando] = useState<number>();
  // Entrou ou saiu um painel: recomeça da divisão inicial.
  const divisao = guardada.partes.length === paineis.length ? guardada : inicio(), larguras = repartir(divisao);
  const mudar = (nova: Divisao) => { setDivisao(nova); onLayoutChange?.(repartir(nova).map(n => Math.round(n * 100) / 100)); };

  const medir = () => paineis.map((_, i) => fila.current!.querySelector<HTMLElement>(`:scope > [data-painel="${i}"]`)!.offsetWidth);
  const limites = (i: number, tudo: number) => { const { minSize = 0, maxSize = Infinity } = paineis[i]!; return [Math.min(minSize, tudo / paineis.length), maxSize] as const; };
  /** Leva a divisória `i` até `quer` px do começo do painel dela. Só os dois vizinhos mudam. */
  const levar = (i: number, quer: number, px: number[]) => {
    const j = i + 1, tudo = px.reduce((a, b) => a + b, 0) || 1, par = px[i]! + px[j]!, [minA, maxA] = limites(i, tudo), [minB, maxB] = limites(j, tudo), fechados = [...divisao.fechados];
    fechados[i] = !!paineis[i]!.collapsible && quer < minA / 2;
    fechados[j] = !fechados[i] && !!paineis[j]!.collapsible && par - quer < minB / 2;
    const a = Math.min(par - minB, maxA, Math.max(minA, par - maxB, quer)), partes = [...divisao.partes];
    // Fechado, ele guarda o tamanho que tinha.
    if (!fechados[i] && !fechados[j]) { const soma = (par / tudo) * 100; partes[i] = (a / tudo) * 100; partes[j] = soma - partes[i]!; }
    mudar({ partes, fechados });
  };
  const alternar = (i: number) => { const qual = divisao.fechados[i] ? i : divisao.fechados[i + 1] ? i + 1 : paineis[i]!.collapsible ? i : paineis[i + 1]!.collapsible ? i + 1 : -1; if (qual >= 0) mudar({ ...divisao, fechados: divisao.fechados.map((f, k) => (k === qual ? !f : f)) }); };
  const sentido = () => (getComputedStyle(fila.current!).direction === "rtl" ? -1 : 1);
  const teclar = (e: KeyboardEvent, i: number) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(i); return; }
    const px = medir(), passo = (e.shiftKey ? 64 : 16) * sentido(), quer = { ArrowRight: px[i]! + passo, ArrowLeft: px[i]! - passo, Home: limites(i, px.reduce((a, b) => a + b, 0))[0], End: Infinity }[e.key];
    if (quer === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    levar(i, quer === Infinity ? px[i]! + px[i + 1]! - limites(i + 1, px.reduce((a, b) => a + b, 0))[0] : quer, px);
  };
  const puxar = (e: PointerEvent<HTMLElement>, i: number) => {
    const px = medir(), s = sentido(), antes = divisao;
    arrastar(e, { mover: dx => { setPuxando(i); levar(i, px[i]! + dx * s, px); }, soltar: (_dx, _v, valeu) => { setPuxando(undefined); if (!valeu) mudar(antes); } });
  };
  return (
    <div className={juntar(styles.raiz, className)}>
      <div ref={fila} role="group" aria-label={label} className={styles.fila} data-puxando={puxando !== undefined || undefined}>
        {paineis.map((p, i) => {
          const fechado = divisao.fechados[i]!, seguinte = paineis[i + 1], meio = !!seguinte && (fechado || divisao.fechados[i + 1]!), agora = Math.round(larguras[i]!), Seta = fechado ? ChevronRight : ChevronLeft;
          return (
            <Fragment key={p.id}>
              <div id={p.id} data-painel={i} data-fechado={fechado || undefined} className={styles.painel} inert={inerte(fechado)} style={{ flexGrow: larguras[i], "--_min": `${fechado ? 0 : (p.minSize ?? 0)}px`, "--_partes": paineis.length, maxWidth: p.maxSize } as CSSProperties}><div className={juntar(styles.dentro, p.className)}>{p.children}</div></div>
              {seguinte ? (
                <div role="separator" tabIndex={0} aria-orientation="vertical" aria-controls={p.id} aria-label={p.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={agora} aria-valuetext={meio ? `${(fechado ? p : seguinte).label} oculto, pressione Enter para mostrar` : `${agora}%`}
                  className={styles.divisoria} data-fechada={meio || undefined} data-puxada={puxando === i || undefined} onKeyDown={e => teclar(e, i)} onPointerDown={e => puxar(e, i)} onClick={() => { if (meio && puxando === undefined) alternar(i); }} onDoubleClick={() => { if (!meio) mudar({ ...inicio(), fechados: divisao.fechados }); }}>
                  <span aria-hidden="true">{meio ? <Seta {...traco} size={14} /> : null}</span>
                </div>
              ) : null}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

export default ResizablePanels;
