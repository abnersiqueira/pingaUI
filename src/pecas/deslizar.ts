import { ritmo } from "./ritmo";

/**
 * Leva cada elemento do lugar antigo ao novo: recebe quantos px acima (negativo) ou abaixo ele estava, sem contar animações.
 * O deslocamento soma ao que já anima, e por isso uma troca no meio de outra não salta.
 * `translate` tem de ser só destas animações: com transição CSS na mesma propriedade, a soma salta.
 */
export function deslizar(movimentos: [HTMLElement, number][]): Animation[] {
  const [primeiro] = movimentos[0] ?? [];
  if (!primeiro?.animate) return [];
  const tempo = ritmo(primeiro, "--g-spring-slow");
  if (!(tempo.duration > 0)) return [];
  return movimentos.filter(([, y]) => Math.abs(y) >= 1).map(([node, y]) => node.animate({ translate: [`0 ${y}px`, "0 0"] }, { ...tempo, composite: "add" }));
}
