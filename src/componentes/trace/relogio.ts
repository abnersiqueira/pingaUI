import { useSyncExternalStore } from "react";

const ouvintes = new Set<() => void>();
let espera: ReturnType<typeof setTimeout> | undefined;
const segundo = () => Math.floor(Date.now() / 1000);
const bater = () => {
  // Na virada do segundo: contando de mil em mil, um atraso pularia um número.
  espera = setTimeout(() => { bater(); ouvintes.forEach(f => f()); }, 1000 - Date.now() % 1000);
};
function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  if (ouvintes.size === 1) bater();
  return () => { ouvintes.delete(ouvinte); if (!ouvintes.size) clearTimeout(espera); };
}

/** A hora em segundos, de um relógio só para a página toda. `null` no servidor. */
export const useRelogio = () => useSyncExternalStore<number | null>(assinar, segundo, () => null);
