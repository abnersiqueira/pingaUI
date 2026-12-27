"use client";

import { useRef, useState, type RefObject } from "react";

export const semFoco = () => !document.activeElement || document.activeElement === document.body;

/** Quem abriu uma janela, tudo em volta dele, e o ponto da tela de onde ela nasce. */
export interface Abertura { caminho: Element[]; ponto?: { x: number; y: number } }

/** Guarda quem abriu ao montar a janela. Ainda na renderização: depois, um autoFocus de dentro já teria levado o foco. */
export function LembrarQuemAbriu({ abertura }: { abertura: RefObject<Abertura> }) {
  useState(() => {
    // O Safari não foca o botão clicado, e sim o contêiner em volta, se algum aceita foco; ali, quem abriu é o alvo do clique em curso.
    const clique = window.event as MouseEvent | undefined, foco = document.activeElement;
    const alvo = (clique?.target as Element | null)?.closest?.("button, a[href], [tabindex]");
    let node = alvo && (!foco || foco.contains(alvo)) ? alvo : semFoco() ? null : foco;
    const nova: Abertura = abertura.current = { caminho: [] }, caixa = node?.getBoundingClientRect();
    // detail 0 é clique de teclado.
    if (clique?.type === "click" && clique.detail) nova.ponto = { x: clique.clientX, y: clique.clientY };
    else if (caixa) nova.ponto = { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
    for (; node; node = node.parentElement) nova.caminho.push(node);
  });
  return null;
}

/** O Radix só devolve o foco a um gatilho dele. Aqui volta também a quem abriu por estado; quem já foi para outro lugar fica lá. */
export function useVoltarFoco() {
  const abertura = useRef<Abertura>({ caminho: [] });
  const voltar = (e?: Event) => {
    if (e?.defaultPrevented) return;
    for (const no of semFoco() ? abertura.current.caminho as HTMLElement[] : []) {
      if (no.isConnected) no.focus?.({ preventScroll: true });
      if (!semFoco()) break;
    }
    // Sem ninguém no caminho, o Radix ainda tenta o gatilho dele.
    if (!semFoco()) e?.preventDefault();
  };
  return [abertura, voltar] as const;
}
