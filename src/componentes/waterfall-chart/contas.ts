import { marcas } from "../../graficos/escala";

export interface WaterfallStep {
  id: string;
  label: string;
  /** Quanto soma ou, se negativo, subtrai. Em um `total`, o valor informado; sem ele, vale a soma até ali. */
  value?: number | null;
  /** Barra que parte do eixo: o começo, um subtotal ou o fim. */
  total?: boolean;
  /** Frase da leitura, no lugar de "de X para Y". */
  detail?: string;
  color?: string;
}
export type WaterfallBaseline = "zero" | "auto" | number;

export interface Parte {
  passo: WaterfallStep;
  tipo: "increase" | "decrease" | "flat" | "total" | "missing";
  de: number;
  /** Onde a soma fica depois desta parte. */
  ate: number;
  /** A soma calculada; em um total informado, pode ser diferente de `ate`. */
  soma: number;
  difere: boolean;
}

/** Tira a sobra do ponto flutuante: 0,1 + 0,2 é 0,3. */
const limpar = (v: number) => Number(v.toPrecision(12));

export function somar(steps: WaterfallStep[]): Parte[] {
  let nivel = 0;
  return steps.map((passo, i) => {
    const valor = Number.isFinite(passo.value) ? passo.value! : null, antes = nivel;
    if (passo.total) {
      nivel = valor ?? antes;
      return { passo, tipo: "total", de: 0, ate: nivel, soma: antes, difere: i > 0 && Math.abs(nivel - antes) > 1e-9 * Math.max(1, Math.abs(antes)) };
    }
    nivel = limpar(antes + (valor ?? 0));
    return { passo, tipo: valor === null ? "missing" : valor > 0 ? "increase" : valor < 0 ? "decrease" : "flat", de: antes, ate: nivel, soma: nivel, difere: false };
  });
}

/** Onde o eixo começa e termina, e de onde partem os totais. `base` diferente de zero é eixo cortado, e a tela avisa. */
export function eixo(partes: Parte[], baseline: WaterfallBaseline = "zero"): { de: number; ate: number; base: number } {
  const niveis = partes.flatMap(p => p.tipo === "total" ? [p.ate] : [p.de, p.ate]);
  const min = Math.min(...niveis), max = Math.max(...niveis);
  if (baseline !== "zero" && min * max > 0) {
    const lado = Math.sign(max), perto = Math.min(Math.abs(min), Math.abs(max)), longe = Math.max(Math.abs(min), Math.abs(max)), folga = longe - perto || longe / 10;
    // Por maior que seja o corte pedido, sobra um pedaço de todo total.
    const base = baseline === "auto" ? (folga < longe / 5 ? marcas(Math.max(0, perto - folga * 0.4), longe)[0]! : 0) : Math.min(baseline * lado, perto - folga * 0.2);
    if (base > 0) return lado > 0 ? { de: base, ate: max, base } : { de: min, ate: -base, base: -base };
  }
  const de = Math.min(0, min), ate = Math.max(0, max);
  return { de, ate: ate === de ? de + 1 : ate, base: 0 };
}
