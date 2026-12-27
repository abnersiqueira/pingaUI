import type { TreeTableColumn, TreeTableRow, TreeTableSort } from "./tree-table";

export type Baixadas<T> = Record<string, TreeTableRow<T>[]>;
export interface Linha<T> { row: TreeTableRow<T>; nivel: number; lugar: number; total: number; pai?: string; abre: boolean }

export const filhosDe = <T,>(row: TreeTableRow<T>, baixadas: Baixadas<T>) => (row.children?.length ? row.children : baixadas[row.id]) ?? row.children;
/** Abre quem tem filhos, ou quem diz que tem e ainda não os buscou. */
export const temFilhos = <T,>(row: TreeTableRow<T>, baixadas: Baixadas<T>) => { const f = filhosDe(row, baixadas); return f ? f.length > 0 : Boolean(row.hasChildren); };

/** O id de toda linha que abre, em qualquer nível. */
export function collectExpandableIds<T>(rows: TreeTableRow<T>[], loaded: Record<string, TreeTableRow<T>[]> = {}): string[] {
  return rows.flatMap(r => (temFilhos(r, loaded) ? [r.id, ...collectExpandableIds(filhosDe(r, loaded) ?? [], loaded)] : []));
}

/** Ordena só entre irmãs: uma filha nunca sai de perto da mãe. */
function ordenar<T>(rows: TreeTableRow<T>[], sort: TreeTableSort | null, columns: TreeTableColumn<T>[]) {
  const valor = sort && columns.find(c => c.id === sort.columnId)?.sortValue;
  if (!valor) return rows;
  const sinal = sort.direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => { const [x, y] = [valor(a.data), valor(b.data)]; return sinal * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "pt-BR", { numeric: true, sensitivity: "base" })); });
}

export function planificar<T>(rows: TreeTableRow<T>[], abertas: ReadonlySet<string>, baixadas: Baixadas<T>, sort: TreeTableSort | null, columns: TreeTableColumn<T>[], nivel = 0, pai?: string): Linha<T>[] {
  return ordenar(rows, sort, columns).flatMap((row, i) => {
    const abre = temFilhos(row, baixadas), linha = { row, nivel, lugar: i + 1, total: rows.length, pai, abre };
    return abre && abertas.has(row.id) ? [linha, ...planificar(filhosDe(row, baixadas) ?? [], abertas, baixadas, sort, columns, nivel + 1, row.id)] : [linha];
  });
}

/** Todas as linhas conhecidas, abertas ou não: cada mãe depois das filhas. */
export const conhecidas = <T,>(rows: TreeTableRow<T>[], baixadas: Baixadas<T>): TreeTableRow<T>[] => rows.flatMap(r => [...conhecidas(filhosDe(r, baixadas) ?? [], baixadas), r]);

/** Escolher uma linha vale para tudo o que está dentro dela; com todas as filhas escolhidas, a mãe também está. */
export function escolher<T>(rows: TreeTableRow<T>[], baixadas: Baixadas<T>, selecionadas: string[], id: string, ligar: boolean): string[] {
  const novas = new Set(selecionadas);
  const marcar = (r: TreeTableRow<T>) => { for (const x of conhecidas([r], baixadas)) { if (ligar) novas.add(x.id); else novas.delete(x.id); } };
  const descer = (lista: TreeTableRow<T>[]): boolean => lista.some(r => {
    if (r.id === id) { marcar(r); return true; }
    const filhos = filhosDe(r, baixadas) ?? [];
    if (!descer(filhos)) return false;
    if (filhos.every(f => novas.has(f.id))) novas.add(r.id); else novas.delete(r.id);
    return true;
  });
  descer(rows);
  return [...novas];
}
