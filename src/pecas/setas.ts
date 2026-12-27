import type { KeyboardEvent } from "react";

const passos: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Um grupo é uma parada só no Tab. As setas, Home e End levam o foco ao próximo item ligado; devolve ele, ou nada. */
export function andar(event: KeyboardEvent, itens: Iterable<HTMLElement>): HTMLElement | undefined {
  const lista = [...itens].filter(item => !item.matches(":disabled, [aria-disabled=true]")), onde = lista.indexOf(event.target as HTMLElement);
  const deitado = event.key === "ArrowRight" || event.key === "ArrowLeft", aoContrario = deitado && getComputedStyle(event.currentTarget).direction === "rtl";
  const passo = (passos[event.key] ?? 0) * (aoContrario ? -1 : 1);
  if (onde < 0 || event.ctrlKey || event.metaKey || event.altKey || (!passo && event.key !== "Home" && event.key !== "End")) return;
  event.preventDefault();
  const novo = passo ? lista[(onde + passo + lista.length) % lista.length] : event.key === "Home" ? lista[0] : lista.at(-1);
  novo!.focus();
  return novo;
}
