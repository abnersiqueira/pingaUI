"use client";

import { useRef, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import camada from "../pecas/camada.module.css";
import { useVidro } from "../pecas/vidro";
import css from "./dica.module.css";

export { css as dica };

/** Ao lado do ponto (ou, com `lado`, centrada em cima ou embaixo dele), dentro da caixa do gráfico. Fica montada, e fechada mostra a última leitura: o conteúdo não some antes da caixa. */
export function Dica({ em, lado, children }: { em: { x: number; y: number } | null; lado?: "cima" | "baixo"; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null), ultima = useRef(children), estava = useRef(false), { classe, atributos } = useVidro("thin"), aberta = em !== null;
  useIsoLayoutEffect(() => {
    const el = caixa.current!, parada = !estava.current;
    estava.current = aberta;
    if (!em) return;
    ultima.current = children;
    const casa = el.offsetParent as HTMLElement | null, w = el.offsetWidth, h = el.offsetHeight, sobra = (casa?.clientWidth ?? 0) - w;
    const teto = (casa?.clientHeight ?? 0) - h, centro = Math.max(0, Math.min(sobra, em.x - w / 2)), acima = em.y - h - 14, abaixo = em.y + 14;
    const x = lado ? centro : em.x + 14 <= sobra ? em.x + 14 : em.x - 14 - w >= 0 ? em.x - 14 - w : centro, y = lado === "cima" ? (acima < 0 ? abaixo : acima) : lado ? (abaixo > teto ? acima : abaixo) : Math.max(0, Math.min(teto, em.y - h / 2));
    // Quem acabou de abrir já nasce no lugar; quem está aberta desliza até ele.
    if (parada) el.style.transitionProperty = "none";
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    if (parada) { void el.offsetWidth; el.style.transitionProperty = ""; }
  });
  return <div ref={caixa} className={`${classe} ${camada.flutua} ${css.dica}`} {...atributos} data-state={aberta ? "open" : "closed"} aria-hidden="true">{aberta ? children : ultima.current}</div>;
}
