export interface Caixa { x: number; y: number; w: number; h: number }

/**
 * Reparte `caixa` em blocos com área proporcional a cada valor, o mais perto possível de quadrados: cada fileira
 * cresce enquanto isso melhora o pior bloco dela. Os valores vêm do maior para o menor.
 */
export function repartir(valores: number[], caixa: Caixa): Caixa[] {
  const total = valores.reduce((a, b) => a + b, 0), feitas: Caixa[] = [], escala = total > 0 ? (caixa.w * caixa.h) / total : 0;
  let { x, y, w, h } = caixa, i = 0;
  const pior = (areas: number[], lado: number) => { const soma = areas.reduce((a, b) => a + b, 0), grossura = soma / lado; return Math.max(...areas.map(a => Math.max(a / grossura / grossura, (grossura * grossura) / a))); };
  while (i < valores.length) {
    const lado = Math.min(w, h), fila = [valores[i]! * escala];
    if (!(lado > 0) || !(fila[0]! > 0)) { while (i++ < valores.length) feitas.push({ x, y, w: 0, h: 0 }); break; }
    while (i + fila.length < valores.length) { const mais = [...fila, valores[i + fila.length]! * escala]; if (!(mais.at(-1)! > 0) || pior(mais, lado) > pior(fila, lado)) break; fila.push(mais.at(-1)!); }
    const grossura = fila.reduce((a, b) => a + b, 0) / lado, emPe = w >= h;
    let anda = emPe ? y : x;
    for (const area of fila) { const c = area / grossura; feitas.push(emPe ? { x, y: anda, w: grossura, h: c } : { x: anda, y, w: c, h: grossura }); anda += c; }
    if (emPe) { x += grossura; w -= grossura; } else { y += grossura; h -= grossura; }
    i += fila.length;
  }
  return feitas;
}
