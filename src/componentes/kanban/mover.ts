/** Os cartões de cada coluna, em ordem. */
export type Quadro = Record<string, string[]>;
/** `index` é a posição final do cartão na coluna. */
export interface KanbanPlace { column: string; index: number }
export type Seta = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

export function mover(quadro: Quadro, id: string, para: KanbanPlace): Quadro {
  if (!quadro[para.column] || !Object.values(quadro).some(ids => ids.includes(id))) return quadro;
  // A coluna que não muda continua a mesma, e quem a desenha não precisa refazê-la.
  const novo = Object.fromEntries(Object.entries(quadro).map(([coluna, ids]) => [coluna, coluna === para.column || ids.includes(id) ? ids.filter(i => i !== id) : ids]));
  novo[para.column]!.splice(Math.max(0, para.index), 0, id);
  return novo;
}

export function lugarDe(quadro: Quadro, id: string): KanbanPlace | null {
  for (const [column, ids] of Object.entries(quadro)) if (ids.includes(id)) return { column, index: ids.indexOf(id) };
  return null;
}

/** Para onde a seta leva o cartão que está em `de`. Pula a coluna que não o aceita; `null` na ponta. */
export function vizinho(quadro: Quadro, colunas: string[], de: KanbanPlace, seta: Seta, aceita: (coluna: string) => boolean): KanbanPlace | null {
  if (seta === "ArrowUp" || seta === "ArrowDown") {
    const index = de.index + (seta === "ArrowUp" ? -1 : 1);
    return index < 0 || index >= quadro[de.column]!.length ? null : { column: de.column, index };
  }
  const passo = seta === "ArrowLeft" ? -1 : 1;
  for (let i = colunas.indexOf(de.column) + passo; i >= 0 && i < colunas.length; i += passo) {
    const column = colunas[i]!;
    if (aceita(column)) return { column, index: Math.min(de.index, quadro[column]!.length) };
  }
  return null;
}
