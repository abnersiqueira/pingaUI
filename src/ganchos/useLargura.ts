import { useState, type RefObject } from "react";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";

/** A largura de dentro do elemento, em px inteiros, sempre em dia. Zero até a primeira medida. */
export function useLargura(alvo: RefObject<HTMLElement | null>, ligado = true) {
  const [largura, setLargura] = useState(0);
  useIsoLayoutEffect(() => {
    const el = alvo.current;
    if (!el || !ligado) return;
    const medir = () => setLargura(Math.floor(el.clientWidth));
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const olho = new ResizeObserver(medir);
    olho.observe(el);
    return () => olho.disconnect();
  }, [alvo, ligado]);
  return largura;
}
