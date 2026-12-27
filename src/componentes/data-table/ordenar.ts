export type Sort = { key: string; dir: "asc" | "desc" } | null;

const collator = new Intl.Collator("pt-BR", { numeric: true });
const isEmpty = (v: unknown) => v === null || v === undefined || v === "" || (typeof v === "number" && Number.isNaN(v)) || (v instanceof Date && Number.isNaN(v.getTime()));

/** Vazios ficam no fim nas duas direções. */
export function ordenar<T>(rows: T[], value: (row: T) => unknown, dir: "asc" | "desc"): T[] {
  const sign = dir === "asc" ? 1 : -1;
  return rows
    .map(row => ({ row, v: value(row) }))
    .sort((a, b) => {
      const ea = isEmpty(a.v), eb = isEmpty(b.v);
      if (ea || eb) return Number(ea) - Number(eb);
      if (typeof a.v === "number" && typeof b.v === "number") return (a.v - b.v) * sign;
      if (a.v instanceof Date && b.v instanceof Date) return (a.v.getTime() - b.v.getTime()) * sign;
      return collator.compare(String(a.v), String(b.v)) * sign;
    })
    .map(item => item.row);
}
