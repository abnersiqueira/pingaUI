import { combina, palavras, paraBusca, semAcento } from "../../pecas/busca";

export interface Emoji { emoji: string; nome: string; /** Nome e termos, prontos para `combina`. */ busca: string; tom: boolean }

/** 0 é o amarelo; de 1 a 5, da pele clara à escura. */
export type EmojiSkinTone = 0 | 1 | 2 | 3 | 4 | 5;

export const ler = (grupos: string[]): Emoji[][] => grupos.map(g => g.split("\n").map(linha => {
  const [emoji = "", nome = "", termos = "", tom] = linha.split("|");
  return { emoji, nome, busca: paraBusca(`${nome} ${termos}`), tom: tom === "1" };
}));

/** Primeiro os que têm no nome o que foi digitado. */
export function buscar(todos: Emoji[], texto: string): Emoji[] {
  const digitadas = palavras(texto);
  if (!digitadas.length) return [];
  const achados = todos.filter(e => combina(e.busca, digitadas));
  const inicio = digitadas.join(" "), peso = (e: Emoji) => { const nome = semAcento(e.nome); return nome === inicio ? 0 : nome.startsWith(inicio) ? 1 : ` ${nome}`.includes(` ${inicio}`) ? 2 : 3; };
  return achados.map(e => [peso(e), e] as const).sort((a, b) => a[0] - b[0]).map(([, e]) => e);
}

const TONS = ["", "🏻", "🏼", "🏽", "🏾", "🏿"];
/** Só para quem aceita tom. scripts/emojis.mjs confere esta conta com a lista oficial. */
export const comTom = (emoji: string, tom: EmojiSkinTone) => tom ? emoji.replace(/(\p{Emoji_Modifier_Base})\uFE0F?/gu, (_, base: string) => base + TONS[tom]) : emoji;
/** O mesmo emoji com qualquer tom. */
export const semTom = (emoji: string) => emoji.replace(/[\u{1F3FB}-\u{1F3FF}\uFE0F]/gu, "");

/** Para onde a tecla leva, entre grupos de `tamanhos` emojis em linhas de `colunas`. `null` é acima da primeira linha. */
export function andar(tamanhos: number[], colunas: number, indice: number, tecla: string): number | null {
  let g = 0, comeco = 0;
  while (g < tamanhos.length - 1 && indice >= comeco + tamanhos[g]!) comeco += tamanhos[g++]!;
  const n = tamanhos[g]!, p = indice - comeco, coluna = p % colunas, linha = p - coluna, total = tamanhos.reduce((a, b) => a + b, 0);
  const antes = tamanhos[g - 1], depois = tamanhos[g + 1];
  switch (tecla) {
    case "ArrowRight": return Math.min(indice + 1, total - 1);
    case "ArrowLeft": return Math.max(indice - 1, 0);
    case "Home": return comeco + linha;
    case "End": return comeco + Math.min(linha + colunas, n) - 1;
    case "PageDown": return depois ? comeco + n : comeco + n - 1;
    case "PageUp": return antes && !p ? comeco - antes : comeco;
    case "ArrowDown":
      if (linha + colunas < n) return comeco + Math.min(p + colunas, n - 1);
      return depois ? comeco + n + Math.min(coluna, depois - 1) : indice;
    case "ArrowUp":
      if (linha > 0) return indice - colunas;
      if (!antes) return null;
      return comeco - antes + Math.min(antes - 1, antes - 1 - ((antes - 1) % colunas) + coluna);
    default: return indice;
  }
}
