const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** Quanto levou, no tamanho que se lê de relance: "850 ms", "1,2 s", "2 min 5 s", "1 h 5 min". */
export function formatDuration(ms: number): string {
  if (Math.round(ms) < 1000) return `${Math.max(0, Math.round(ms))} ms`;
  const s = Math.round(ms / 100) / 10;
  if (s < 60) return `${decimal.format(s)} s`;
  const total = Math.round(ms / 1000), min = Math.floor(total / 60), resto = total % 60;
  if (min >= 60) return `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
  return `${min} min${resto ? ` ${resto} s` : ""}`;
}
