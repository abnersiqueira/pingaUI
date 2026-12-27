import { useRef, useState, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import { aoParar } from "./ritmo";
import styles from "./vao.module.css";

/**
 * Abre e fecha a altura do conteúdo. Ao fechar, segura o último até sumir; fechado, não existe na página.
 * O espaço em volta fica dentro do conteúdo: um `gap` do lado de fora apareceria e sumiria num salto.
 */
export function Vao({ open, children }: { open: boolean; children: ReactNode }) {
  const node = useRef<HTMLDivElement>(null);
  const ultimo = useRef(children);
  const [fase, setFase] = useState<"fechado" | "movendo" | "parado">(open ? "parado" : "fechado");
  if (fase === (open ? "fechado" : "parado")) setFase("movendo");
  useIsoLayoutEffect(() => { if (open) ultimo.current = children; });
  useIsoLayoutEffect(() => {
    const el = node.current;
    if (!el) return;
    // Pelo DOM: React 18 e 19 tratam a propriedade inert de formas diferentes.
    el.toggleAttribute("inert", !open);
    if (fase !== "movendo") return;
    return aoParar(el, () => setFase(open ? "parado" : "fechado"));
  }, [open, fase]);
  if (!open && fase === "fechado") return null;
  return (
    <div ref={node} className={styles.vao} data-open={open || undefined} data-moving={fase === "movendo" || undefined}>
      <div>{open ? children : ultimo.current}</div>
    </div>
  );
}
