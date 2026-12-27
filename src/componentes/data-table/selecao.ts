/** Marca ou desmarca um id; com intervalo, aplica de `anchor` até `id` na ordem visível. */
export function selecionar(selected: readonly string[], ids: readonly string[], id: string, anchor: string | null): string[] {
  const next = new Set(selected);
  const on = !next.has(id);
  const to = ids.indexOf(id);
  const from = anchor === null ? -1 : ids.indexOf(anchor);
  for (const item of from < 0 ? [id] : ids.slice(Math.min(from, to), Math.max(from, to) + 1)) {
    if (on) next.add(item); else next.delete(item);
  }
  return [...next];
}
