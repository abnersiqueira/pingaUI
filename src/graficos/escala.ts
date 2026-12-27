export type Ponto = [x: number, y: number];

/** Marcas redondas que cobrem de `min` a `max`, em volta de `quantas` faixas. */
export function marcas(min: number, max: number, quantas = 4): number[] {
  if (min === max) { min = Math.min(0, min); max = Math.max(max, min + 1); }
  const bruto = (max - min) / quantas, casa = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map(f => f * casa).find(p => p >= bruto * 0.999)!;
  const de = Math.floor(min / passo + 1e-9), ate = Math.ceil(max / passo - 1e-9);
  return Array.from({ length: ate - de + 1 }, (_, i) => Number(((de + i) * passo).toPrecision(12)));
}

const n = (v: number) => Number(v.toFixed(2));
/** Curva que passa por todos os pontos sem inventar pico entre eles. `reta` liga em linha reta. */
export function caminho(p: Ponto[], reta = false): string {
  if (!p.length) return "";
  const inicio = `M${n(p[0]![0])},${n(p[0]![1])}`;
  if (reta || p.length < 3) return inicio + p.slice(1).map(([x, y]) => `L${n(x)},${n(y)}`).join("");
  const d = p.slice(1).map(([x, y], i) => (y - p[i]![1]) / (x - p[i]![0] || 1));
  const m = p.map((_, i) => { const a = d[i - 1] ?? d[0]!, b = d[i] ?? d.at(-1)!; return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return inicio + p.slice(1).map(([x, y], i) => {
    const [x0, y0] = p[i]!, t = (x - x0) / 3;
    return `C${n(x0 + t)},${n(y0 + m[i]! * t)} ${n(x - t)},${n(y - m[i + 1]! * t)} ${n(x)},${n(y)}`;
  }).join("");
}

/** Azul, laranja, verde e roxo: a ordem em que duas séries mais se distinguem, também para quem não vê cores. Depois da quarta, junte em "Outros". */
const ordem = [1, 3, 4, 2];
export const corDaSerie = (i: number, cores?: string[]) => cores?.[i] ?? `var(--pinga-series-${ordem[i % 4]})`;

// Criar um formatador custa caro, e um gráfico pede centenas de números por desenho.
const formatos = new Map<number, Intl.NumberFormat>();
export const numero = (casas = 0) => {
  const f = formatos.get(casas) ?? new Intl.NumberFormat("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
  formatos.set(casas, f);
  return (v: number) => f.format(v).replace("-", "−");
};
export const porcento = (v: number, casas = 0) => `${numero(casas)(v * 100)}%`;

const curto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }), livre = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
/** Para a margem do gráfico: 1,2 mil no lugar de 1.200. */
export const resumido = (v: number) => curto.format(v).replace("-", "−");
/** Até uma casa, e nenhuma se o número é redondo. */
export const solto = (v: number) => livre.format(v).replace("-", "−");
/** A parte de um todo. O que existe e não chega a 1% não vira zero. */
export const fatia = (v: number, todo: number, casas = 0) => {
  const p = todo > 0 ? v / todo : 0;
  return p > 0 && p < 0.01 && !casas ? "<1%" : `${casas ? solto(p * 100) : numero(0)(p * 100)}%`;
};
export const comUnidade = (texto: string, unidade: string) => (unidade ? `${texto} ${unidade}` : texto);
/** As quatro cores do tema na ordem, e tons de cinza da quinta em diante. */
export const corDaParte = (i: number, propria?: string) => propria ?? (i < 4 ? `var(--pinga-series-${i + 1})` : `color-mix(in oklab, var(--g-text) ${Math.max(16, 54 - (i - 4) * 14)}%, var(--g-surface))`);
/** Largura de um texto pequeno, em px, sem medir na página. Sobra um pouco. */
export const larguraDe = (texto: string) => Math.ceil(texto.length * 7);
/** O índice do ponto mais perto de `x`, com `quantos` pontos de `de` a `ate`. */
export const maisPerto = (x: number, quantos: number, de: number, ate: number) => Math.max(0, Math.min(quantos - 1, Math.round(((x - de) / (ate - de || 1)) * (quantos - 1))));
