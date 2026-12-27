/** O valor abaixo do qual fica a parte `q` da lista, que já vem em ordem. */
export function quantil(ordem: number[], q: number) {
  const onde = (ordem.length - 1) * q, de = Math.floor(onde);
  return ordem[de]! + (onde - de) * ((ordem[de + 1] ?? ordem[de]!) - ordem[de]!);
}

/** A largura do alisamento pela regra de Silverman: curta com muitos valores, longa com poucos. */
export function largura(ordem: number[]) {
  const n = ordem.length, media = ordem.reduce((a, b) => a + b, 0) / n, desvio = Math.sqrt(ordem.reduce((a, v) => a + (v - media) ** 2, 0) / Math.max(1, n - 1)), miolo = (quantil(ordem, 0.75) - quantil(ordem, 0.25)) / 1.34;
  return 0.9 * (Math.min(desvio, miolo || desvio) || Math.abs(media) * 0.1 || 1) * n ** -0.2;
}

/** Quanto os valores se juntam perto de cada `x`: um sino em cada valor, todos somados. */
export const densidade = (valores: number[], xs: number[], h: number) => xs.map(x => valores.reduce((a, v) => a + Math.exp(-0.5 * ((x - v) / h) ** 2), 0) / (valores.length * h * Math.sqrt(2 * Math.PI)));
