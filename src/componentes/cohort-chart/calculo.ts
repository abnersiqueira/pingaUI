export interface Cohort {
  /** Nome da turma, em geral o mês de entrada. */
  label: string;
  /** Quantos clientes, ou quanta receita, a turma tinha ao entrar. */
  size: number;
  /** Quanto ficou em cada período, a partir do de entrada, em valor absoluto. A lista termina no período atual; `null` é um dado que falta. */
  values: (number | null)[];
  /** O último valor é de um período que ainda não acabou: aparece tracejado e fica fora da média. */
  partial?: boolean;
}
export interface Media { taxa: number | null; turmas: number }
/** Turma e idade. `i` -1 é a linha da média. */
export interface Lugar { i: number; j: number }

export const taxa = (c: Cohort, j: number) => { const v = c.values[j]; return v == null || !(c.size > 0) ? null : v / c.size; };
export const parcial = (c: Cohort, j: number) => Boolean(c.partial) && j === c.values.length - 1;

/** O que ficou de todas as turmas juntas: soma dos valores sobre soma dos tamanhos. A média simples daria a uma turma de 10 o peso de uma de 1.000. */
export function medias(turmas: Cohort[]): Media[] {
  return Array.from({ length: Math.max(0, ...turmas.map(c => c.values.length)) }, (_, j) => {
    let ficou = 0, entrou = 0, n = 0;
    for (const c of turmas) if (taxa(c, j) !== null && !parcial(c, j)) { ficou += c.values[j]!; entrou += c.size; n++; }
    return { taxa: n ? ficou / entrou : null, turmas: n };
  });
}

export function faixa(turmas: Cohort[]): [number, number] {
  const t = turmas.flatMap(c => c.values.map((_, j) => taxa(c, j))).filter(v => v !== null);
  return t.length ? [Math.min(...t), Math.max(...t)] : [0, 1];
}

/** A cor de um valor na escala, da mais fraca à mais forte. */
export function tom(cores: string[], valor: number, [min, max]: [number, number]) {
  const p = (max > min ? Math.max(0, Math.min(1, (valor - min) / (max - min))) : 1) * (cores.length - 1), k = Math.min(Math.floor(p), cores.length - 2);
  return `color-mix(in oklab, ${cores[k + 1]} ${Math.round((p - k) * 100)}%, ${cores[k]})`;
}
