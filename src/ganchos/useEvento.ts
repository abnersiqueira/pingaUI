import { useCallback, useInsertionEffect, useRef } from "react";

/** O papel do useEffectEvent, que só existe a partir do React 19.2: a função não muda e sempre lê o valor mais novo.
 * Chamar só em efeitos e eventos, nunca durante a renderização. */
export function useEvento<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const atual = useRef(fn);
  // Antes dos efeitos de layout, que já podem chamá-la.
  useInsertionEffect(() => { atual.current = fn; });
  return useCallback((...args: A) => atual.current(...args), []);
}
