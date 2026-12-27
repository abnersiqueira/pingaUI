import { useRef, type MutableRefObject } from "react";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import styles from "./marca.module.css";
import { ritmo } from "./ritmo";

/** Onde a marca do grupo estava por último. Uma por grupo, com `useRef(null)`. */
export type LugarDaMarca = MutableRefObject<DOMRect | null>;

/**
 * O fundo da opção escolhida. Mora dentro dela, e por isso nunca sai do lugar quando a página muda de tamanho;
 * quando a escolha passa para outra, a marca nova parte de onde a velha estava. O grupo precisa de `isolation: isolate`.
 */
export function Marca({ lugar, duracao, className }: { lugar: LugarDaMarca; duracao?: number; className?: string }) {
  const node = useRef<HTMLSpanElement>(null);
  useIsoLayoutEffect(() => {
    const el = node.current!, de = lugar.current, ate = el.getBoundingClientRect();
    if (de && el.animate && (de.x !== ate.x || de.y !== ate.y)) {
      const tempo = ritmo(el, "--g-spring");
      if (tempo.duration > 0) el.animate({
        translate: [`${de.x - ate.x}px ${de.y - ate.y}px`, "0 0"], width: [`${de.width}px`, `${ate.width}px`], height: [`${de.height}px`, `${ate.height}px`],
      }, duracao === undefined ? tempo : { ...tempo, duration: duracao });
    }
    return () => { lugar.current = el.isConnected ? el.getBoundingClientRect() : null; };
  }, []);
  return <span ref={node} className={[styles.marca, className].filter(Boolean).join(" ")} aria-hidden="true" />;
}
