export const DIA = 86_400_000;
export type Janela = [number, number];

/** A janela dentro dos dados e nunca mais curta que `minimo`. `presa` diz a ponta que não se mexe quando falta espaço. */
export function ajeitar([a, b]: Janela, [de, ate]: Janela, minimo: number, presa: "a" | "b" | "tamanho" = "a"): Janela {
  const curto = Math.min(minimo, ate - de);
  if (a > b) [a, b] = [b, a];
  if (presa === "tamanho") { const tam = Math.min(ate - de, Math.max(curto, b - a)), i = Math.max(de, Math.min(ate - tam, a)); return [i, i + tam]; }
  a = Math.max(de, Math.min(ate, a)); b = Math.max(de, Math.min(ate, b));
  if (b - a < curto) { if (presa === "b") { a = Math.max(de, b - curto); b = Math.max(b, a + curto); } else { b = Math.min(ate, a + curto); a = Math.min(a, b - curto); } }
  return [a, b];
}

const partes = (t: number) => { const d = new Date(t); return [d.getUTCFullYear(), d.getUTCMonth()] as const; };
/** Datas redondas, no máximo `quantas`: dias, semanas, meses ou anos. */
export function datasDoEixo([a, b]: Janela, quantas: number): { t: number; tipo: "dia" | "mes" | "ano" }[] {
  const dias = Math.max(1, (b - a) / DIA), passo = [1, 2, 7, 14].find(p => dias / p <= quantas);
  if (passo) {
    // As semanas contam da segunda-feira: 5 de janeiro de 1970 foi uma.
    const base = passo > 2 ? 4 * DIA : Math.floor(a / DIA) * DIA, primeiro = base + Math.ceil((a - base) / (passo * DIA)) * passo * DIA;
    return Array.from({ length: Math.max(0, Math.floor((b - primeiro) / (passo * DIA)) + 1) }, (_, i) => ({ t: primeiro + i * passo * DIA, tipo: "dia" as const }));
  }
  const meses = [1, 2, 3, 6, 12, 24, 60, 120].find(p => dias / (30.4 * p) <= quantas) ?? 120, [ano, mes] = partes(a), lista: { t: number; tipo: "mes" | "ano" }[] = [];
  for (let m = Math.floor((ano * 12 + mes) / meses) * meses; ; m += meses) { const t = Date.UTC(Math.floor(m / 12), m % 12, 1); if (t > b) return lista; if (t >= a - DIA) lista.push({ t: Math.max(a, t), tipo: m % 12 ? "mes" : "ano" }); }
}

/** O índice do valor mais perto de `t`, numa lista em ordem. */
export function pertoDe(ts: number[], t: number) {
  let a = 0, b = ts.length - 1;
  while (a < b) { const m = (a + b) >> 1; if (ts[m]! < t) a = m + 1; else b = m; }
  return a > 0 && t - ts[a - 1]! <= ts[a]! - t ? a - 1 : a;
}
