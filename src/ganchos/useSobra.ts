import type { RefObject } from "react";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";
import styles from "../pecas/sobra.module.css";

/** Classe de quem rola: some aos poucos na ponta em que ainda há o que ver. */
export const sobra = styles.sobra!;

/** Escreve em `data-sobra` para que lado ainda há conteúdo escondido: `inicio`, `fim` ou os dois. */
export function useSobra(ref: RefObject<HTMLElement | null>, eixo: "x" | "y" = "x") {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => {
      const onde = Math.abs(eixo === "x" ? el.scrollLeft : el.scrollTop), resto = (eixo === "x" ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight) - onde;
      const lados = [onde > 1 && "inicio", resto > 1 && "fim"].filter(Boolean).join(" ");
      if (lados) el.dataset.sobra = lados; else delete el.dataset.sobra;
    };
    medir();
    el.addEventListener("scroll", medir, { passive: true });
    const olho = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(medir);
    olho?.observe(el);
    for (const filho of el.children) olho?.observe(filho);
    return () => { el.removeEventListener("scroll", medir); olho?.disconnect(); };
  }, [eixo]);
}
