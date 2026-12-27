import { useEffect, type RefObject } from "react";
import { useEvento } from "./useEvento";

/** Avisa quando o elemento entra e sai da tela. Sem IntersectionObserver, vale como já à vista. */
export function useNaTela(alvo: RefObject<Element | null>, avisar: (naTela: boolean) => void, ligado = true) {
  const dizer = useEvento(avisar);
  useEffect(() => {
    if (!ligado || !alvo.current) return;
    if (typeof IntersectionObserver === "undefined") { dizer(true); return; }
    const olho = new IntersectionObserver(entradas => dizer(entradas.at(-1)!.isIntersecting), { threshold: 0.4 });
    olho.observe(alvo.current);
    return () => olho.disconnect();
  }, [alvo, dizer, ligado]);
}
