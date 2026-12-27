/** Centavos inteiros de um decimal com ponto. Conta no texto: `1.005 * 100` daria 100,4999. Meio centavo vai para longe do zero. */
export function centavos(texto: string): number {
  const [, sinal, inteiro, casas = ""] = /^(-?)(\d*)\.?(\d*)$/.exec(texto)!;
  const total = BigInt(`${inteiro}${casas.slice(0, 2).padEnd(2, "0")}`) + (casas.charAt(2) >= "5" ? 1n : 0n);
  return Number(sinal ? -total : total);
}

/** Vazio, `NaN` e infinito dão `null`. */
export function emCentavos(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  const [base = "", expoente] = String(value).split("e");
  if (!expoente) return centavos(base);
  // 1e-7 não chega a meio centavo; de 1e21 em diante não há casas.
  return Number(expoente) < 0 ? 0 : Number(BigInt(value) * 100n);
}

export const milhares = (inteiro: string) => inteiro.replace(/\B(?=(\d{3})+$)/g, ".");

/** Centavos como se escreve: `-1.234,50`. */
export function escrever(total: number): string {
  const n = BigInt(Math.abs(total)).toString().padStart(3, "0");
  return `${total < 0 ? "-" : ""}${milhares(n.slice(0, -2))},${n.slice(-2)}`;
}

/** `1234.56` vira `"R$ 1.234,56"`, com espaço fixo. Vazio e `NaN` são `""`, nunca `R$ 0,00`. */
export function formatMoney(value: number | null | undefined): string {
  const total = emCentavos(value);
  return total === null ? "" : escrever(total).replace(/^-?/, "$&R$$\u00a0");
}
