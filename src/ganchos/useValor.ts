import { useState } from "react";
import { useEvento } from "./useEvento";

/** Valor que pode ser de quem usa a peça ou dela mesma. Escolher sempre avisa. */
export function useValor<T, A extends unknown[] = []>(de: T | undefined, padrao: T | (() => T), avisar?: (valor: T, ...resto: A) => void) {
  const [meu, setMeu] = useState(padrao);
  const mudar = useEvento((novo: T, ...resto: A) => { setMeu(() => novo); avisar?.(novo, ...resto); });
  return [de === undefined ? meu : de, mudar] as const;
}
