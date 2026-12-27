"use client";

import { useRef } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { letrasDe, visivel } from "../../pecas/letras";
import { ritmo } from "../../pecas/ritmo";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./text-morph.module.css";

export interface TextMorphProps {
  children: string;
  as?: "span" | "div" | "p" | "strong" | "h1" | "h2" | "h3";
  className?: string;
  id?: string;
}

/** Cada letra ganha uma chave pela vez em que aparece: o segundo "a" de antes é o segundo "a" de agora. */
function comChave(texto: string) {
  const vezes = new Map<string, number>();
  return letrasDe(texto).map(letra => { const n = vezes.get(letra) ?? 0; vezes.set(letra, n + 1); return { letra, chave: `${letra}${n}` }; });
}

export function TextMorph({ children, as: Etiqueta = "span", className, id }: TextMorphProps) {
  const caixa = useRef<HTMLSpanElement>(null);
  const antes = useRef<{ texto: string; largura: number; onde: Map<string, number> }>(undefined);

  // Compara o lugar de cada letra antes e depois da troca.
  useIsoLayoutEffect(() => {
    const el = caixa.current!, velho = antes.current;
    const letras = [...el.querySelectorAll<HTMLElement>("[data-letra]")];
    const onde = new Map(letras.map(l => [l.dataset.letra!, l.offsetLeft]));
    antes.current = { texto: children, largura: el.offsetWidth, onde };
    if (!velho || velho.texto === children || !el.animate) return;
    const tempo = ritmo(el, "--g-spring-slow"), some = ritmo(el, "--g-exit"), surge = ritmo(el, "--g-enter");
    if (!(tempo.duration > 0) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate({ width: [`${velho.largura}px`, `${el.offsetWidth}px`] }, tempo);
    for (const l of letras) {
      const x = velho.onde.get(l.dataset.letra!);
      if (x === undefined) l.animate({ opacity: [0, 1], filter: ["blur(2px)", "none"] }, { ...surge, delay: 60, fill: "backwards" });
      else if (x !== l.offsetLeft) l.animate({ translate: [`${x - l.offsetLeft}px 0`, "0 0"] }, tempo);
    }
    // As que saem não existem mais no React: uma cópia apaga no lugar em que estavam.
    for (const [chave, x] of velho.onde) if (!onde.has(chave)) {
      const copia = document.createElement("span");
      copia.className = styles.sai!;
      copia.textContent = visivel(chave.replace(/\d+$/, "") || " ");
      copia.style.left = `${x}px`;
      el.append(copia);
      const saida = copia.animate({ opacity: [1, 0], filter: ["none", "blur(2px)"] }, { ...some, fill: "forwards" });
      saida.onfinish = saida.oncancel = () => copia.remove();
    }
  }, [children]);

  return (
    <Etiqueta id={id} className={juntar(styles.texto, className)}>
      <span className={leitor.srOnly}>{children}</span>
      <span ref={caixa} aria-hidden="true" className={styles.caixa}>
        {comChave(children).map(({ letra, chave }) => <span key={chave} data-letra={chave}>{visivel(letra)}</span>)}
      </span>
    </Etiqueta>
  );
}

export default TextMorph;
