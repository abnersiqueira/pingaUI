import { useEffect, useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";

/**
 * Se o controle em foco dentro de `origem` some, leva o foco ao `destino`, em vez de deixá-lo cair no `<body>`.
 * Quem já saiu para outro lugar não tem o foco puxado de volta. O destino precisa de `tabIndex={-1}`.
 */
export function useGuardarFoco(origem: RefObject<HTMLElement | null>, destino: RefObject<HTMLElement | null> = origem) {
  const ultimo = useRef<Element | null>(null);
  useEffect(() => {
    const guardar = (alvo: Element | null) => { ultimo.current = alvo !== origem.current && origem.current?.contains(alvo) ? alvo : null; };
    const ouvir = (event: FocusEvent) => guardar(event.target as Element);
    guardar(document.activeElement);
    document.addEventListener("focusin", ouvir);
    return () => document.removeEventListener("focusin", ouvir);
  }, [origem]);
  useIsoLayoutEffect(() => {
    const alvo = ultimo.current, foco = document.activeElement;
    if (!alvo || (alvo.isConnected && !alvo.closest("[inert]"))) return;
    ultimo.current = null;
    // Em um trecho inert, o navegador só tira o foco no quadro seguinte.
    if (foco === document.body || foco === alvo) destino.current?.focus({ preventScroll: true });
  });
}
