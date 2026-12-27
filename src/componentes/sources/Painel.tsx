"use client";

import { X } from "lucide-react";
import { useReducer, useRef, type KeyboardEvent, type RefObject } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import fecharStyles from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import painel from "../../pecas/painel.module.css";
import toque from "../../pecas/toque.module.css";
import { useVidro } from "../../pecas/vidro";
import { Fonte } from "./Fonte";
import { lerCitacao, type Fontes, type No } from "./mesa";
import type { SourcesProps } from "./tipos";
import styles from "./sources.module.css";

interface PainelProps extends Pick<SourcesProps, "renderSource" | "onOpen"> { fontes: Fontes; raiz: RefObject<HTMLElement | null> }

const VAO = 8;
/** Embaixo da citação; em cima, se só lá couber. Nunca sai da tela. */
function posicionar(caixa: HTMLElement, alvo: HTMLElement) {
  const r = alvo.getBoundingClientRect(), { clientWidth, clientHeight } = document.documentElement;
  const acima = r.top - 2 * VAO, abaixo = clientHeight - r.bottom - 2 * VAO, sobe = acima > abaixo && caixa.scrollHeight + 2 > abaixo;
  const x = Math.max(VAO, Math.min(r.left - VAO, clientWidth - caixa.offsetWidth - VAO));
  caixa.style.setProperty("--_cabe", `${sobe ? acima : abaixo}px`);
  caixa.style.inset = sobe ? `auto auto ${clientHeight - r.top + VAO}px ${x}px` : `${r.bottom + VAO}px auto auto ${x}px`;
}

function Aberto({ no, fontes, raiz, ...resto }: PainelProps & { no: No }) {
  const { mesa, textos, classes } = fontes, vidro = useVidro(), caixa = useRef<HTMLDivElement>(null), { juntas, nome } = lerCitacao(fontes, no.ids);
  const fechar = () => mesa.abrir(null);
  useEsc(true, () => {
    const foco = document.activeElement;
    if (foco !== document.body && foco !== no.el && !caixa.current!.contains(foco)) return false;
    fechar();
  });

  useIsoLayoutEffect(() => {
    const el = caixa.current!, fechar = () => mesa.abrir(null);
    // A camada nativa passa por cima de tudo sem sair do lugar no HTML: leva o tema, e nenhuma área que rola a corta.
    if (el.showPopover) { el.popover = "manual"; el.showPopover(); }
    // Quadro a quadro, só enquanto aberto: a página rola, e a resposta que chega empurra a citação sem avisar.
    let quadro = 0;
    const seguir = () => { posicionar(el, no.el); quadro = requestAnimationFrame(seguir); };
    seguir();
    el.focus({ preventScroll: true });
    // A citação saiu de vista, também dentro de uma área que rola.
    const olho = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(([e]) => { if (!e!.isIntersecting) fechar(); });
    olho?.observe(no.el);
    // Ao soltar, e não ao encostar: rolar com o dedo não fecha.
    const soltar = (e: PointerEvent) => { if (!mesa.tem(e.target) && !el.contains(e.target as Node)) fechar(); };
    document.addEventListener("pointerup", soltar, true);
    const origem = raiz.current;
    return () => {
      cancelAnimationFrame(quadro);
      olho?.disconnect();
      document.removeEventListener("pointerup", soltar, true);
      const foco = document.activeElement;
      if (foco === document.body || el.contains(foco)) (no.el.isConnected ? no.el : origem)?.focus({ preventScroll: true });
    };
  }, [mesa, no, raiz]);

  const teclar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const el = e.currentTarget, foco = document.activeElement, paradas = [...el.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex='0']")];
    if (e.shiftKey ? foco !== el && foco !== paradas[0] : foco !== paradas.at(-1)) return;
    // O painel vem depois da resposta no HTML. Partindo da citação, o Tab segue a ordem da leitura.
    no.el.focus({ preventScroll: true });
    if (e.shiftKey) e.preventDefault();
    fechar();
  };
  return (
    <div
      ref={caixa} id={no.chave} role="dialog" aria-label={nome} tabIndex={-1} {...vidro.atributos} className={juntar(vidro.classe, painel.painel, styles.painel, classes.panel)} onKeyDown={teclar}
      onBlur={e => { const para = e.relatedTarget; if (para && para !== no.el && !e.currentTarget.contains(para)) fechar(); }}
    >
      {juntas.map(item => <Fonte key={item.source.id} {...resto} item={item} fontes={fontes} place="panel" />)}
      <button type="button" className={juntar(toque.toque, fecharStyles.fechar, styles.fechar)} aria-label={textos.close} onClick={fechar}><X {...traco} size={16} /></button>
    </div>
  );
}

/** Um só para a resposta inteira, seja qual for a citação aberta. */
export function Painel(props: PainelProps) {
  const { mesa } = props.fontes, [, redesenhar] = useReducer((n: number) => n + 1, 0);
  useIsoLayoutEffect(() => { mesa.avisar = redesenhar; }, [mesa]);
  return mesa.aberta ? <Aberto key={mesa.aberta.chave} {...props} no={mesa.aberta} /> : null;
}
