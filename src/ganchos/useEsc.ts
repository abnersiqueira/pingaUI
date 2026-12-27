import { useEffect, useRef } from "react";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";

/** Enquanto `ativo`, o Esc é daqui, a não ser que `fazer` devolva `false`. Na window: o Radix ouve no document, e fecharia junto a camada em volta. */
export function useEsc(ativo: boolean, fazer: () => boolean | void) {
  const ultimo = useRef(fazer);
  useIsoLayoutEffect(() => { ultimo.current = fazer; });
  useEffect(() => {
    if (!ativo) return;
    const teclar = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing || ultimo.current() === false) return;
      e.preventDefault();
      e.stopPropagation();
    };
    addEventListener("keydown", teclar, true);
    return () => removeEventListener("keydown", teclar, true);
  }, [ativo]);
}
