"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { Ellipsis } from "lucide-react";
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { CaixaDeMenu, Itens } from "../../pecas/MenuDeAcoes";
import { Button } from "../button/Button";
import styles from "./swipe-actions.module.css";

export interface SwipeAction {
  label: string;
  icon: ReactNode;
  tone?: "neutral" | "accent" | "danger";
  onSelect: () => void;
  /** A linha volta ao lugar depois da ação. Sem ela, a linha se fecha, porque vai sair da lista. */
  keepRow?: boolean;
}
export interface SwipeActionsProps {
  label: string;
  children: ReactNode;
  className?: string;
}
export interface SwipeActionsRowProps {
  /** Nome da linha, para o menu dela. */
  label: string;
  /** Reveladas ao arrastar para a direita. */
  leading?: SwipeAction[];
  /** Reveladas ao arrastar para a esquerda. */
  trailing?: SwipeAction[];
  /** Arrastar até o fim aciona a primeira. */
  fullSwipe?: boolean;
  children: ReactNode;
  className?: string;
}

const LARGURA = 76, INTENCAO = 8;
/** Uma linha aberta por vez. */
const Aberta = createContext<{ id: string; abrir: (id: string) => void }>({ id: "", abrir() {} });

export function SwipeActions({ label, children, className }: SwipeActionsProps) {
  const [id, abrir] = useState("");
  const valor = useMemo(() => ({ id, abrir }), [id]);
  return <Aberta.Provider value={valor}><ul role="list" aria-label={label} className={juntar(styles.lista, className)}>{children}</ul></Aberta.Provider>;
}

export function SwipeActionsRow({ label, leading = [], trailing = [], fullSwipe = true, children, className }: SwipeActionsRowProps) {
  const id = useId(), lista = useContext(Aberta), linha = useRef<HTMLLIElement>(null);
  const gesto = useRef<{ x: number; y: number; de: number; anda: boolean }>(undefined), onde = useRef(0), arrastou = useRef(false);
  const [lado, setLado] = useState(0), [saiu, setSaiu] = useState(false);
  // Outra linha se abriu.
  if (lado && lista.id !== id) setLado(0);
  const descanso = lado > 0 ? leading.length * LARGURA : lado < 0 ? -trailing.length * LARGURA : 0;
  const mover = (x: number) => { onde.current = x; linha.current!.style.setProperty("--_x", `${x}px`); linha.current!.toggleAttribute("data-inicio", x > 0); };
  const parar = (novo: number) => { setLado(novo); lista.abrir(novo ? id : ""); mover(novo > 0 ? leading.length * LARGURA : novo < 0 ? -trailing.length * LARGURA : 0); };
  const pousar = useEvento(() => mover(descanso));
  useEffect(() => { if (!gesto.current) pousar(); }, [lado, pousar]);

  const acionar = (acao: SwipeAction) => {
    parar(0);
    if (!acao.keepRow) setSaiu(true);
    acao.onSelect();
  };
  // Se quem usa não tirou a linha, como numa falha, ela volta.
  useEffect(() => {
    if (!saiu) return;
    const espera = setTimeout(() => setSaiu(false), 1500);
    return () => clearTimeout(espera);
  }, [saiu]);

  const pegar = (event: PointerEvent) => {
    arrastou.current = false;
    if (event.button || !event.isPrimary || (event.target as Element).closest("input, textarea, select, [contenteditable=true]")) return;
    gesto.current = { x: event.clientX, y: event.clientY, de: onde.current, anda: false };
  };
  const arrastar = (event: PointerEvent<HTMLDivElement>) => {
    const g = gesto.current;
    if (!g) return;
    const dx = event.clientX - g.x;
    if (!g.anda) {
      if (Math.abs(event.clientY - g.y) > INTENCAO) { gesto.current = undefined; return; }
      if (Math.abs(dx) < INTENCAO) return;
      g.anda = arrastou.current = true;
      // No jsdom não existe; no navegador, segura o gesto fora da linha.
      event.currentTarget.setPointerCapture?.(event.pointerId);
      linha.current!.dataset.arrasta = "";
    }
    let x = g.de + dx;
    const acoes = x > 0 ? leading : trailing, largura = linha.current!.offsetWidth, limite = fullSwipe ? largura : acoes.length * LARGURA;
    // Sem ação deste lado, a linha resiste.
    if (!acoes.length) x *= 0.15; else if (Math.abs(x) > limite) x = Math.sign(x) * (limite + (Math.abs(x) - limite) * 0.15);
    mover(x);
    linha.current!.toggleAttribute("data-cheia", fullSwipe && !!acoes.length && Math.abs(x) > Math.max(largura * 0.6, acoes.length * LARGURA + 40));
  };
  const soltar = (event: PointerEvent) => {
    const g = gesto.current;
    gesto.current = undefined;
    if (!g?.anda) return;
    const no = linha.current!, x = onde.current, acoes = x > 0 ? leading : trailing, cheia = no.hasAttribute("data-cheia") && event.type === "pointerup";
    delete no.dataset.arrasta;
    no.removeAttribute("data-cheia");
    if (cheia) { acionar(acoes[0]!); return; }
    parar(acoes.length && Math.abs(x) > (g.de ? acoes.length * LARGURA * 0.6 : LARGURA * 0.4) ? Math.sign(x) : 0);
  };
  const clicar = (event: MouseEvent) => {
    // O clique que fecha a linha, ou que sobra do arraste, não é do conteúdo.
    if (arrastou.current || lado) { event.preventDefault(); event.stopPropagation(); if (!arrastou.current) parar(0); arrastou.current = false; }
  };
  const fundo = (acoes: SwipeAction[], onde: "inicio" | "fim") => acoes.length ? (
    <div className={styles.fundo} data-onde={onde} aria-hidden="true">
      {(onde === "fim" ? [...acoes].reverse() : acoes).map(a => <button key={a.label} type="button" tabIndex={-1} data-tone={a.tone ?? "neutral"} data-primeira={a === acoes[0] || undefined} onClick={() => acionar(a)}><span className={styles.icone}>{a.icon}</span><span className={styles.nome}>{a.label}</span></button>)}
    </div>
  ) : null;
  const todas = [...leading, ...trailing];
  return (
    <li ref={linha} className={juntar(styles.linha, className)} data-saiu={saiu || undefined} style={{ "--_n": leading.length, "--_m": trailing.length } as CSSProperties}>
      <div className={styles.janela}>
        {fundo(leading, "inicio")}{fundo(trailing, "fim")}
        <div className={styles.frente} onPointerDown={pegar} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar} onClickCapture={clicar} onDragStart={event => event.preventDefault()}>
          <div className={styles.conteudo}>{children}</div>
          {todas.length ? (
            <Radix.Root>
              <Radix.Trigger asChild><Button variant="ghost" size="sm" iconOnly className={styles.mais} data-swipe-more="" aria-label={`Ações de ${label}`}><Ellipsis size={16} {...traco} /></Button></Radix.Trigger>
              <CaixaDeMenu align="end"><Itens itens={todas.map(a => ({ label: a.label, icon: a.icon, destructive: a.tone === "danger", onSelect: () => acionar(a) }))} /></CaixaDeMenu>
            </Radix.Root>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export default SwipeActions;
