import { ritmo } from "./ritmo";

const correndo = new WeakMap<Element, Animation>();

/** Tranco curto de quem não aceita a tecla. Com movimento reduzido, só a borda muda de cor e volta. */
export function recusar(node: HTMLElement | null) {
  if (!node?.animate) return;
  // Recusar de novo no meio parte de onde está.
  const { translate } = getComputedStyle(node), tranco = ritmo(node, "--g-spring").duration;
  const input = node.querySelector("input")!, { borderColor } = getComputedStyle(input);
  correndo.get(node)?.cancel();
  correndo.set(node, tranco > 0
    ? node.animate({ translate: [translate, "-3px", "3px", "0px"], easing: "ease-out" }, tranco)
    : input.animate({ borderColor: [borderColor, "var(--g-danger)", borderColor] }, 2 * ritmo(node, "--g-fast").duration || 0));
}
