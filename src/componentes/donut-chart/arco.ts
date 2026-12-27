const giro = (r: number, a: number) => [Number((r * Math.sin(a)).toFixed(2)), Number((-r * Math.cos(a)).toFixed(2))] as const;

/** O pedaço de um anel entre dois ângulos, em volta de (0, 0) e a partir do alto. `vao` é o espaço reto entre vizinhos, igual por dentro e por fora. */
export function fatiaDoAnel(de: number, ate: number, fora: number, dentro: number, vao: number) {
  const recuo = (r: number) => Math.min((ate - de) / 2 - 0.002, Math.asin(Math.min(1, vao / 2 / r))), a = recuo(fora), b = recuo(dentro), grande = ate - de - 2 * a > Math.PI ? 1 : 0, grandeB = ate - de - 2 * b > Math.PI ? 1 : 0;
  return `M${giro(fora, de + a)}A${fora},${fora} 0 ${grande} 1 ${giro(fora, ate - a)}L${giro(dentro, ate - b)}A${dentro},${dentro} 0 ${grandeB} 0 ${giro(dentro, de + b)}Z`;
}
