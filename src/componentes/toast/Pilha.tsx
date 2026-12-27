"use client";

import { Component, type ReactNode, type RefObject } from "react";
import { deslizar } from "../../pecas/deslizar";
import { ritmo } from "../../pecas/ritmo";
import { emUso } from "./toast";

/** Soma um deslocamento lateral que termina em zero: a volta e o arremesso partem de onde o dedo soltou. */
export function arrastar(node: HTMLElement, x: number, variavel: "--g-spring" | "--g-enter") {
  // Com movimento reduzido, a mola é zero, e o aviso só esmaece onde está.
  if (node.animate && ritmo(node, "--g-spring").duration > 0) node.animate({ translate: [`${x}px 0`, "0 0"] }, { ...ritmo(node, variavel), composite: "add", id: "arrasto" });
}

/** O WebKit não rola uma lista que deixa o clique passar. Quando a pilha não cabe, ela já ocupa a altura toda, e a lista pode receber o mouse. */
const marcarRolagem = (lista: HTMLElement) => lista.toggleAttribute("data-rola", lista.scrollHeight > lista.clientHeight);
const saiu = (node: HTMLElement) => node.dataset.state === "closed";
interface Lugar { x: number; y: number; largura: number; saiu: boolean; naTela: number }

/**
 * Mantém a pilha no lugar: quem sai deixa o fluxo onde está, e os outros deslizam.
 * É uma classe porque só getSnapshotBeforeUpdate vê a tela de antes, inclusive no meio de uma animação de altura.
 */
export class Pilha extends Component<{ lista: RefObject<HTMLOListElement | null>; children: ReactNode }> {
  limpar?: AbortController;
  mudou = -Infinity;
  noFim = true;
  tamanhos?: ResizeObserver;

  get avisos() { return [...(this.props.lista.current?.children ?? [])] as HTMLElement[]; }
  /** Lugar na tela, sem contar animações. Quem já saiu guarda o seu em style.top. */
  y(node: HTMLElement) { return node.style.top ? parseFloat(node.style.top) : node.offsetTop - this.props.lista.current!.scrollTop; }

  override componentDidMount() {
    const lista = this.props.lista.current!, { signal } = (this.limpar = new AbortController());
    // Com uma janela aberta, o Radix trava a rolagem da página, e a pilha rolaria junto com ela.
    for (const tipo of ["wheel", "touchmove"]) lista.addEventListener(tipo, event => event.stopPropagation(), { passive: true, signal });
    // Quem vê o mais novo continua vendo, mesmo que ele cresça ou a tela gire. Sair do fim é só com a pessoa rolando para cima.
    let ultimo = 0;
    const medir = () => {
      const topo = lista.scrollTop;
      this.noFim = lista.scrollHeight - lista.clientHeight - topo < 2 || (this.noFim && topo >= ultimo);
      ultimo = topo;
    };
    // Mede antes: a pilha rolada sai de baixo do mouse, e isso pode chegar antes do evento de rolagem.
    const mostrarFim = () => { marcarRolagem(lista); medir(); if (this.noFim && !emUso(lista)) lista.scrollTop = lista.scrollHeight; };
    lista.addEventListener("scroll", medir, { signal });
    lista.addEventListener("mouseleave", mostrarFim, { signal });
    // Não existe no jsdom, onde os sistemas testam as telas deles.
    this.tamanhos = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(mostrarFim);
    this.tamanhos?.observe(lista);
    // Um aviso novo empurra a pilha. Se outro para sob o mouse parado, o clique era para o que estava ali: "Desfazer" agiria no registro errado.
    let sob: Element | null = null, x = 0, y = 0;
    const aviso = (event: Event) => (event.target as Element).closest("[data-toast-id]");
    lista.addEventListener("pointermove", event => { if (event.pointerType === "mouse") { sob = aviso(event); ({ clientX: x, clientY: y } = event); } }, { signal });
    lista.addEventListener("click", event => {
      const parado = Math.hypot(event.clientX - x, event.clientY - y) < 3, agora = aviso(event);
      // detail 0 é clique de teclado. Fechar vários no mesmo ponto é de propósito, e não conta.
      if (event.detail && sob && sob !== agora && parado && performance.now() - this.mudou < 600) { event.preventDefault(); event.stopImmediatePropagation(); sob = agora; }
      else if ((event.target as Element).closest("[data-toast-close]")) sob = null;
    }, { capture: true, signal });
  }
  override componentWillUnmount() { this.limpar?.abort(); this.tamanhos?.disconnect(); }

  override getSnapshotBeforeUpdate() {
    const lista = this.props.lista.current;
    const lugares = new Map(this.avisos.map((node): [HTMLElement, Lugar] => [node, {
      x: lista!.offsetLeft + node.offsetLeft, y: this.y(node), largura: node.offsetWidth, saiu: saiu(node), naTela: node.getBoundingClientRect().x,
    }]));
    return { lugares, topo: lista?.scrollTop ?? 0, foco: lista?.querySelector(":focus")?.closest<HTMLElement>("[data-toast-id]") };
  }

  override componentDidUpdate(_props: unknown, _state: unknown, { lugares, topo, foco }: ReturnType<Pilha["getSnapshotBeforeUpdate"]>) {
    const lista = this.props.lista.current;
    if (!lista) return;
    // A Moldura mede o aviso já no tamanho novo. Se ele encolhe, o navegador corta a rolagem, e isso pareceria a pessoa rolando para cima.
    if (lista.scrollTop < topo) lista.scrollTop = topo;
    const avisos = this.avisos;
    for (const node of avisos) {
      const antes = lugares.get(node);
      if (!antes || antes.saiu === saiu(node)) continue;
      if (saiu(node)) {
        Object.assign(node.style, { top: `${antes.y}px`, left: `${antes.x}px`, width: `${antes.largura}px` });
        if (node.contains(document.activeElement)) lista.focus({ preventScroll: true });
        continue;
      }
      Object.assign(node.style, { top: "", left: "", width: "" });
      // Reaberto durante o arremesso: volta de onde está.
      const arrastos = node.getAnimations?.().filter(a => a.id === "arrasto") ?? [];
      arrastos.forEach(a => a.cancel());
      if (arrastos.length) arrastar(node, antes.naTela - node.getBoundingClientRect().x, "--g-spring");
    }
    // Um update tirou o botão que estava em foco.
    if (foco && document.activeElement === document.body) (foco.isConnected ? foco : lista).focus({ preventScroll: true });
    const movimentos = avisos.filter(node => lugares.has(node) && !saiu(node)).map((node): [HTMLElement, number] => [node, lugares.get(node)!.y - this.y(node)]);
    deslizar(movimentos);
    // Também com movimento reduzido, em que nada anima, e com um aviso que ainda vai crescer.
    if (movimentos.some(([node, y]) => Math.abs(y) >= 1 || node.dataset.moving !== undefined)) {
      this.mudou = performance.now();
      // Conta de quando a pessoa viu: em aparelho lento, o primeiro quadro pode demorar mais que o prazo todo.
      requestAnimationFrame(() => { this.mudou = performance.now(); });
    }
    avisos.forEach(node => this.tamanhos?.observe(node));
    marcarRolagem(lista);
  }

  override render() { return this.props.children; }
}
