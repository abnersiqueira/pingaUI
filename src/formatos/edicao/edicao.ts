/** O texto na tela. `digitado` diz se a última mudança foi por tecla, e não por colagem nem de fora. */
export interface Estado { texto: string; cursor: number; digitado: boolean; antes?: Estado }
/** O trecho [inicio, fim) do texto de antes deu lugar a `trecho`. */
export interface Edicao { inicio: number; fim: number; trecho: string; paraFrente: boolean }
export interface Formato<V> {
  /** O que o texto da tela significa. */
  valor(texto: string): V;
  /** Como a tela mostra um valor que veio de fora. */
  texto(value: V | null | undefined): string;
  /** `null`: recusou, e o campo dá o tranco. O mesmo estado de volta: ignorou, sem sinal. */
  editar(antes: Estado, edicao: Edicao): Estado | null;
  valido(estado: Estado): boolean;
}

export const noFim = (texto: string, digitado = false): Estado => ({ texto, cursor: texto.length, digitado });

/** Descobre a edição pelo cursor: o que está depois dele é comum aos dois textos. `selecao` é onde a seleção começava. */
export function mudanca(antes: string, depois: string, cursor: number, inputType?: string, selecao = Infinity): Edicao {
  // Sem inputType é o navegador preenchendo o campo.
  if (!inputType || inputType.startsWith("history") || inputType === "insertReplacementText") return { inicio: 0, fim: antes.length, trecho: depois, paraFrente: false };
  const fim = Math.max(0, antes.length - (depois.length - cursor));
  let inicio = 0;
  while (inicio < Math.min(fim, cursor, selecao) && antes[inicio] === depois[inicio]) inicio++;
  return { inicio, fim, trecho: depois.slice(inicio, cursor), paraFrente: inputType === "deleteContentForward" };
}

export const quantos = (texto: string, aceito: RegExp) => [...texto].filter(c => aceito.test(c)).length;
/** O lugar logo depois do n-ésimo caractere aceito. */
export function posicao(texto: string, aceito: RegExp, n: number) {
  let i = 0;
  for (; n > 0 && i < texto.length; i++) if (aceito.test(texto[i]!)) n--;
  return i;
}
/** A edição contada só nos caracteres aceitos. Apagar sobre um separador apaga o vizinho. */
export function logica(texto: string, { inicio, fim, trecho, paraFrente }: Edicao, aceito: RegExp) {
  let a = quantos(texto.slice(0, inicio), aceito), b = quantos(texto.slice(0, fim), aceito);
  if (!trecho && a === b) { if (paraFrente) b++; else a = Math.max(0, a - 1); }
  return { a, b };
}
