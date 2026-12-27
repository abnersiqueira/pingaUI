// Cada campo do texto que o Excel e o Planilhas põem na área de transferência. Aspas só valem quando fecham bem antes de um separador.
const CAMPO = /"([^"]*(?:""[^"]*)*)"(?=[\t\r\n]|$)|[^\t\r\n]*/y;

export function deTsv(texto: string): string[][] {
  const linhas: string[][] = [[]];
  for (let i = 0; ;) {
    CAMPO.lastIndex = i;
    const [campo, entreAspas] = CAMPO.exec(texto)!;
    linhas.at(-1)!.push(entreAspas === undefined ? campo : entreAspas.replace(/""/g, '"').replace(/\r\n?/g, "\n"));
    i += campo.length;
    if (i >= texto.length) return linhas;
    if (texto[i] === "\t") { i++; continue; }
    i += texto.startsWith("\r\n", i) ? 2 : 1;
    // A planilha termina com uma quebra a mais.
    if (i >= texto.length) return linhas;
    linhas.push([]);
  }
}

export const paraTsv = (linhas: string[][]) =>
  linhas.map(l => l.map(c => (/[\t\r\n]|^"/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join("\t")).join("\n");

// Colado no Excel, um texto que começa assim vira fórmula, e pode chamar programa ou mandar dado para fora. As larguras cheias valem no Excel japonês.
const FORMULA = /^'*\s*[=+\-@＝＋－＠]/;
/** Só algarismos e separadores: número negativo e telefone. O pior que acontece é uma conta. */
const NUMERO = /^[+-][\d\s().,/-]*$/;
/** O apóstrofo diz à planilha que é texto. Quem já começava com um ganha outro, para a volta ser exata. */
export const semFormula = (texto: string) => (FORMULA.test(texto) && !NUMERO.test(texto) ? `'${texto}` : texto);
export const comFormula = (texto: string) => (texto.startsWith("'") && FORMULA.test(texto) ? texto.slice(1) : texto);
