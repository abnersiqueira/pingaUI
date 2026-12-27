import { porcento } from "../../graficos/escala";

export type Quantidade = number | number[];
const valido = (v: number | undefined) => (v !== undefined && v > 0 && Number.isFinite(v) ? v : 0);

/** Um número por segmento. O que não se sabe de quem é vai para uma parte a mais, no fim. */
export function partes(v: Quantidade, segmentos: number): number[] {
  if (!Array.isArray(v)) return [...Array<number>(segmentos).fill(0), valido(v)];
  return [...Array.from({ length: segmentos }, (_, i) => valido(v[i])), v.slice(segmentos).reduce((soma, p) => soma + valido(p), 0)];
}
export const soma = (v: Quantidade) => partes(v, 0)[0]!;

/** Sem base, não há taxa. */
export const razao = (parte: number, base: number) => (base > 0 ? parte / base : undefined);
/** Uma casa, sem dizer 100% quando alguém saiu nem 0% quando alguém ficou. */
export const taxa = (r: number | undefined) => r === undefined ? "–" : r > 0 && r < 0.0005 ? "<0,1%" : r < 1 && r >= 0.9995 ? "99,9%" : porcento(r, 1);

/** Índice da etapa em que mais se perdeu, ou -1 se ninguém saiu. */
export function maiorPerda(totais: number[], por: "count" | "rate"): number {
  let maior = 0, onde = -1;
  totais.forEach((v, i) => {
    const antes = totais[i - 1];
    if (!antes) return;
    const perda = por === "rate" ? 1 - v / antes : antes - v;
    if (perda > maior) { maior = perda; onde = i; }
  });
  return onde;
}

/** Um lado do trecho, no eixo do funil: reto enquanto é a etapa, e só então vai à medida da próxima. */
export interface Lado { de: number; ate: number; inicio: number; fim: number }
export function tracar(vertical: boolean, reta: boolean) {
  const n = (v: number) => Number(v.toFixed(2)), ponto = (m: number, c: number) => (vertical ? `${n(c)},${n(m)}` : `${n(m)},${n(c)}`);
  const ida = ({ de, ate, inicio, fim }: Lado) => {
    const w = ate - de, dobra = de + w * 0.42;
    return `${ponto(de, inicio)}L${ponto(dobra, inicio)}${reta ? "L" : `C${ponto(dobra + w * 0.34, inicio)} ${ponto(ate - w * 0.3, fim)} `}${ponto(ate, fim)}`;
  };
  const volta = ({ de, ate, inicio, fim }: Lado) => {
    const w = ate - de, dobra = de + w * 0.42;
    return `${ponto(ate, fim)}${reta ? "L" : `C${ponto(ate - w * 0.3, fim)} ${ponto(dobra + w * 0.34, inicio)} `}${ponto(dobra, inicio)}L${ponto(de, inicio)}`;
  };
  return { faixa: (a: Lado, b: Lado) => `M${ida(a)}L${volta(b)}Z`, linha: (lados: Lado[]) => `M${lados.map(ida).join("L")}` };
}
