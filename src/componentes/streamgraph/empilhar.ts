export type Modo = "wiggle" | "silhouette" | "zero";
export interface Camada { i: number; de: number[]; ate: number[] }

/** As maiores no meio, e cada uma do lado que está mais vazio: assim, o que mais varia entorta menos as outras. */
function deDentroParaFora(series: number[][]) {
  const total = series.map(s => s.reduce((a, b) => a + b, 0)), baixo: number[] = [], cima: number[] = [];
  let somaBaixo = 0, somaCima = 0;
  for (const i of total.map((_, k) => k).sort((a, b) => total[b]! - total[a]!)) if (somaBaixo <= somaCima) { baixo.unshift(i); somaBaixo += total[i]!; } else { cima.push(i); somaCima += total[i]!; }
  return [...baixo, ...cima];
}

/** Uma camada sobre a outra, de baixo para cima. `wiggle` escolhe a base que deixa as bordas o mais planas possível. */
export function empilhar(series: number[][], modo: Modo): Camada[] {
  const n = series[0]?.length ?? 0, ordem = modo === "zero" ? series.map((_, i) => i) : deDentroParaFora(series), base = Array<number>(n).fill(0), total = Array.from({ length: n }, (_, p) => series.reduce((a, s) => a + s[p]!, 0));
  if (modo === "silhouette") for (let p = 0; p < n; p++) base[p] = -total[p]! / 2;
  if (modo === "wiggle") for (let p = 1; p < n; p++) {
    // A inclinação média das bordas, com peso para as camadas grossas, é o quanto a base desce ou sobe.
    let peso = 0, abaixo = 0;
    for (const i of ordem) { const muda = series[i]![p]! - series[i]![p - 1]!, grossa = (series[i]![p]! + series[i]![p - 1]!) / 2; peso += grossa * (abaixo + muda / 2); abaixo += muda; }
    const medio = (total[p]! + total[p - 1]!) / 2;
    base[p] = base[p - 1]! - (medio ? peso / medio : 0);
  }
  const altura = [...base];
  return ordem.map(i => { const de = [...altura], ate = altura.map((a, p) => a + series[i]![p]!); ate.forEach((v, p) => { altura[p] = v; }); return { i, de, ate }; });
}
