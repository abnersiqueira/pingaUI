"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { inerte } from "../../lib/inerte";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { ritmo } from "../../pecas/ritmo";
import leitor from "../../pecas/so-leitor.module.css";
import { Button } from "../button/Button";
import styles from "./card-stack.module.css";

export type CardDecision = "left" | "right";
export interface CardStackProps<T> {
  items: T[];
  getKey: (item: T) => string;
  /** O nome do cartão, lido por leitores de tela. */
  getLabel: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onDecide?: (item: T, decision: CardDecision) => void;
  onUndo?: (item: T, decision: CardDecision) => void;
  onReset?: () => void;
  labels?: { left: string; right: string };
  /** Como contar cada decisão: "Ana passou", "Ana ficou". */
  outcomes?: { left: string; right: string };
  label?: string;
  /** O que aparece quando os cartões acabam. */
  renderEmpty?: (reset: () => void) => ReactNode;
  className?: string;
}

const LONGE = 96;
const lado = (d: CardDecision) => (d === "right" ? 1 : -1);
const puxado = (x: number) => `translateX(${x}px) rotate(${x / 18}deg)`;

export function CardStack<T>({ items, getKey, getLabel, renderCard, onDecide, onUndo, onReset, labels = { left: "Passar", right: "Manter" }, outcomes = { left: "passou", right: "ficou" }, label = "Cartões", renderEmpty, className }: CardStackProps<T>) {
  const id = useId(), pilha = useRef<HTMLDivElement>(null), [feitas, setFeitas] = useState<{ item: T; key: string; decision: CardDecision }[]>([]), [saindo, setSaindo] = useState<{ item: T; key: string; decision: CardDecision; de: number }[]>([]), [aviso, setAviso] = useState("");
  const gesto = useRef<{ x: number; y: number; ultimo: number; quando: number; veloz: number; pego: boolean }>(undefined), volta = useRef<{ key: string; de: number }>(undefined);
  const decididas = new Set(feitas.map(f => f.key)), restam = items.filter(i => !decididas.has(getKey(i))), topo = restam[0];
  const cartao = (key: string) => [...(pilha.current?.children ?? [])].find(c => (c as HTMLElement).dataset.key === key)?.firstElementChild as HTMLElement | undefined;
  const puxar = (x: number | null) => {
    const el = topo && cartao(getKey(topo));
    if (!el) return;
    el.style.transform = x === null ? "" : puxado(x);
    el.style.setProperty("--_puxa", String(x === null ? 0 : Math.max(-1, Math.min(1, x / LONGE))));
    el.toggleAttribute("data-pego", x !== null);
  };
  const decidir = (decision: CardDecision, de = 0) => {
    if (topo === undefined) return;
    const feita = { item: topo, key: getKey(topo), decision }, faltam = restam.length - 1;
    puxar(null);
    setFeitas([...feitas, feita]);
    setSaindo(s => [...s.filter(o => o.key !== feita.key), { ...feita, de }]);
    setAviso(`${getLabel(topo)} ${outcomes[decision]}. ${faltam === 0 ? "Todos os cartões revisados." : faltam === 1 ? "Resta 1." : `Restam ${faltam}.`}`);
    onDecide?.(topo, decision);
  };
  const desfazer = () => {
    const ultima = feitas.at(-1);
    if (!ultima) return;
    volta.current = { key: ultima.key, de: lado(ultima.decision) };
    setFeitas(feitas.slice(0, -1));
    setSaindo(s => s.filter(o => o.key !== ultima.key));
    setAviso(`${getLabel(ultima.item)} voltou para a pilha.`);
    onUndo?.(ultima.item, ultima.decision);
  };
  const reiniciar = () => { setFeitas([]); setSaindo([]); setAviso("Pilha recomeçada."); onReset?.(); pilha.current?.focus(); };

  // Quem saiu voa para o lado da decisão e some; quem voltou faz o caminho de volta.
  const voando = useRef(new Map<string, Animation>());
  useIsoLayoutEffect(() => {
    const fora = (d: number) => `translateX(${d * (pilha.current!.offsetWidth + 80)}px) rotate(${d * 18}deg)`;
    for (const s of saindo) {
      if (voando.current.has(s.key)) continue;
      const el = cartao(s.key), sumir = () => { voando.current.delete(s.key); setSaindo(l => l.filter(o => o !== s)); }, tempo = el?.animate ? ritmo(el, "--g-spring-slow") : { duration: 0 };
      if (!el || !(tempo.duration > 0)) { sumir(); continue; }
      const a = el.animate([{ transform: puxado(s.de), opacity: 1 }, { transform: fora(lado(s.decision)), opacity: 0 }], { duration: 320, easing: "cubic-bezier(0.3, 0, 0.7, 0.6)", fill: "forwards" });
      voando.current.set(s.key, a);
      a.onfinish = sumir;
    }
    for (const [key, a] of voando.current) if (!saindo.some(s => s.key === key)) { a.cancel(); voando.current.delete(key); }
    const v = volta.current, el = v && cartao(v.key);
    volta.current = undefined;
    if (v && el?.animate) { const tempo = ritmo(el, "--g-spring-slow"); if (tempo.duration > 0) el.animate([{ transform: fora(v.de), opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], tempo); }
  });

  const pegar = (event: PointerEvent<HTMLElement>) => {
    if (event.button || !event.isPrimary || (event.target as Element).closest("a, button, input, select, textarea")) return;
    gesto.current = { x: event.clientX, y: event.clientY, ultimo: event.clientX, quando: event.timeStamp, veloz: 0, pego: false };
  };
  const arrastar = (event: PointerEvent<HTMLElement>) => {
    const g = gesto.current;
    if (!g) return;
    if (!g.pego) { if (Math.abs(event.clientX - g.x) < 6) return; g.pego = true; event.currentTarget.setPointerCapture?.(event.pointerId); }
    g.veloz = (event.clientX - g.ultimo) / Math.max(1, event.timeStamp - g.quando); g.ultimo = event.clientX; g.quando = event.timeStamp;
    puxar(event.clientX - g.x);
  };
  const soltar = (event: PointerEvent<HTMLElement>) => {
    const g = gesto.current;
    gesto.current = undefined;
    if (!g?.pego) return;
    const x = event.clientX - g.x, atirou = Math.abs(g.veloz) > 0.5 && Math.sign(g.veloz) === Math.sign(x) && Math.abs(x) > 24;
    if (event.type === "pointerup" && (Math.abs(x) > LONGE || atirou)) decidir(x > 0 ? "right" : "left", x); else puxar(null);
  };
  const teclar = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    const fazer = { ArrowRight: () => decidir("right"), ArrowLeft: () => decidir("left"), Backspace: desfazer }[event.key];
    if (fazer) { event.preventDefault(); fazer(); }
  };
  const lugar = topo === undefined ? 0 : items.indexOf(topo) + 1;
  const desenhar = (item: T, fundo: number, sai: boolean) => {
    const key = getKey(item), noTopo = !sai && fundo === 0;
    return (
      <div key={key} data-key={key} className={styles.vaga} data-sai={sai || undefined} data-espera={fundo > 2 || undefined} style={{ "--_fundo": Math.min(fundo, 3), zIndex: sai ? 9 : 5 - fundo } as CSSProperties} aria-hidden={noTopo ? undefined : true} inert={inerte(!noTopo)}>
        <div className={styles.cartao} {...(noTopo ? { role: "group", "aria-label": `${getLabel(item)}, ${lugar} de ${items.length}`, onPointerDown: pegar, onPointerMove: arrastar, onPointerUp: soltar, onPointerCancel: soltar } : {})} onDragStart={event => event.preventDefault()}>
          <div className={styles.face}>{renderCard(item)}</div>
          <span className={styles.selo} data-lado="right" aria-hidden="true"><Check {...traco} size={16} />{labels.right}</span>
          <span className={styles.selo} data-lado="left" aria-hidden="true"><X {...traco} size={16} />{labels.left}</span>
        </div>
      </div>
    );
  };
  const fora = saindo.filter(s => decididas.has(s.key));
  return (
    <div className={juntar(styles.raiz, className)}>
      <div ref={pilha} className={styles.pilha} role="group" aria-roledescription="pilha de cartões" aria-label={label} aria-describedby={id} tabIndex={0} onKeyDown={teclar}>
        {[...fora.map(s => desenhar(s.item, 0, true)), ...restam.slice(0, 4).map((item, i) => desenhar(item, i, false))]}
        {topo === undefined ? <div key="fim" className={styles.fim}>{renderEmpty ? renderEmpty(reiniciar) : <p>Todos os cartões revisados</p>}</div> : null}
      </div>
      <div className={styles.acoes}>
        <Button variant="secondary" aria-disabled={topo === undefined || undefined} onClick={() => decidir("left")}><X {...traco} size={16} />{labels.left}</Button>
        <Button variant="ghost" aria-disabled={feitas.length ? undefined : true} onClick={desfazer}><RotateCcw {...traco} size={16} />Desfazer</Button>
        <Button aria-disabled={topo === undefined || undefined} onClick={() => decidir("right")}><Check {...traco} size={16} />{labels.right}</Button>
      </div>
      <p id={id} hidden>Arraste o cartão de cima, ou use as setas esquerda e direita: {labels.left.toLocaleLowerCase("pt-BR")} ou {labels.right.toLocaleLowerCase("pt-BR")}. Backspace desfaz a última decisão.</p>
      <p className={leitor.srOnly} role="status" aria-live="polite">{aviso}</p>
    </div>
  );
}

export default CardStack;
