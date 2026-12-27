import { caminho, type Ponto } from "../../graficos/escala";

export type ForecastRange = readonly [low: number, high: number];
export interface ForecastPoint {
  /** `"2026-12"`, `"2026-12-30"`, `"2026-12-30T09:00"` ou um texto qualquer. Um ponto por período, na ordem. */
  date: string;
  /** O que aconteceu. `null` é lacuna: a linha para e recomeça. */
  value?: number | null;
  /** O que se espera. Em um período já realizado, entra na leitura como o que estava previsto. */
  forecast?: number | null;
  /** Uma ou mais faixas de incerteza, na ordem de `rangeLabels`. */
  ranges?: (ForecastRange | null)[];
  /** Meta só deste período. Vale mais que a do gráfico; `null` tira. */
  target?: number | null;
  /** O mesmo período antes, para comparar. */
  previous?: number | null;
}

type Valor = number | null;
const limpo = (v: Valor | undefined): Valor => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Separa o que chegou em séries, e troca número inválido por lacuna. */
export function preparar(data: ForecastPoint[], alvo?: number) {
  const real = data.map(p => limpo(p.value)), previsto = data.map(p => limpo(p.forecast));
  const meta = data.map(p => limpo(p.target === undefined ? alvo : p.target)), anterior = data.map(p => limpo(p.previous));
  const quantas = data.reduce((n, p) => Math.max(n, p.ranges?.length ?? 0), 0);
  const faixas = Array.from({ length: quantas }, (_, k) => data.map((p): ForecastRange | null => {
    const a = limpo(p.ranges?.[k]?.[0]), b = limpo(p.ranges?.[k]?.[1]);
    return a === null || b === null ? null : [Math.min(a, b), Math.max(a, b)];
  }));
  const ultimo = real.findLastIndex(v => v !== null), tem = (s: Valor[]) => s.some(v => v !== null);
  return { total: data.length, real, previsto, meta, anterior, faixas, ultimo, temReal: ultimo >= 0, temPrevisto: tem(previsto), temMeta: tem(meta), temAnterior: tem(anterior) };
}
export type Serie = ReturnType<typeof preparar>;

/** Trechos seguidos: a falta de dado interrompe a linha. */
export function trechos<T>(total: number, ler: (i: number) => T | null): [number, T][][] {
  const todos: [number, T][][] = [];
  let aberto: [number, T][] | null = null;
  for (let i = 0; i < total; i++) {
    const v = ler(i);
    if (v === null) { aberto = null; continue; }
    if (!aberto) todos.push(aberto = []);
    aberto.push([i, v]);
  }
  return todos;
}

/** Um ponto sem vizinho vira um círculo, para não sumir. */
export const linha = (partes: Ponto[][], reta: boolean) => partes.map(p => caminho(p, reta) + (p.length > 1 ? "" : "m-2,0a2,2 0 1 0 4,0a2,2 0 1 0 -4,0")).join("");

/** O contorno entre duas linhas: vai por cima e volta por baixo. */
export const entre = (cima: Ponto[], baixo: Ponto[], reta: boolean) => `${caminho(cima, reta)}L${caminho([...baixo].reverse(), reta).slice(1)}Z`;
