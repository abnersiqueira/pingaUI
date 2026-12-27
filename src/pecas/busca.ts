export const semAcento = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** O texto pronto para `combina`: sem acento, com um espaço em volta de cada palavra. */
export const paraBusca = (texto: string) => ` ${semAcento(texto).replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

export const palavras = (texto: string) => semAcento(texto).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Cada palavra digitada precisa começar uma palavra do texto. */
export const combina = (pronto: string, digitadas: string[]) => digitadas.every(p => pronto.includes(` ${p}`));

/** Onde `quer` aparece em `texto`, sem ligar para acento: começo e fim, ou nada. Prefere o começo de uma palavra. */
export function acharTrecho(texto: string, quer: string): [number, number] | null {
  const alvo = semAcento(quer.trim());
  if (!alvo) return null;
  // Uma letra pode virar duas, ou nenhuma: `origem` guarda de onde cada uma veio.
  let liso = "";
  const origem: number[] = [];
  let i = 0;
  for (const letra of texto) { const s = semAcento(letra); for (let k = 0; k < s.length; k++) origem.push(i); liso += s; i += letra.length; }
  origem.push(texto.length);
  let onde = -1;
  for (let j = liso.indexOf(alvo); j >= 0; j = liso.indexOf(alvo, j + 1)) { if (onde < 0) onde = j; if (j === 0 || !/[\p{L}\p{N}]/u.test(liso[j - 1]!)) { onde = j; break; } }
  return onde < 0 ? null : [origem[onde]!, origem[onde + alvo.length]!];
}
