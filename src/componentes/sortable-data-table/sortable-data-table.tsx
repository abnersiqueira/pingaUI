"use client";

import { ArrowUp } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { deslizar } from "../../pecas/deslizar";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import { Button } from "../button/Button";
import { Checkbox } from "../checkbox/checkbox";
import styles from "./sortable-data-table.module.css";

export type SortDirection = "asc" | "desc";
export type SortState = { key: string; direction: SortDirection };
export type DataColumn<T> = {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: unknown, row: T) => ReactNode;
  numeric?: boolean;
  width?: number | string;
};
export type SortableDataTableProps<T extends Record<string, unknown>> = {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: keyof T | ((row: T) => string);
  /** O nome da tabela, lido por leitores de tela. */
  caption?: string;
  emptyMessage?: string;
  defaultSort?: SortState;
  onSortChange?: (sort: SortState) => void;
  selectable?: boolean;
  selectedKeys?: string[];
  defaultSelectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  itemName?: { one: string; other: string };
};

/** Vazio vai sempre para o fim, nas duas direções. */
function comparar(a: unknown, b: unknown, sinal: number) {
  const [va, vb] = [a === null || a === undefined || a === "", b === null || b === undefined || b === ""];
  if (va || vb) return Number(va) - Number(vb);
  const n = (v: unknown) => (typeof v === "number" || typeof v === "boolean" || v instanceof Date ? Number(v) : NaN), [x, y] = [n(a), n(b)];
  return sinal * (Number.isNaN(x) || Number.isNaN(y) ? String(a).localeCompare(String(b), "pt-BR", { numeric: true, sensitivity: "base" }) : x - y);
}

export function SortableDataTable<T extends Record<string, unknown>>({ rows, columns, rowKey, caption = "Tabela de dados", emptyMessage = "Nenhuma linha para mostrar", defaultSort, onSortChange, selectable = false, selectedKeys, defaultSelectedKeys = [], onSelectionChange, itemName = { one: "linha", other: "linhas" } }: SortableDataTableProps<T>) {
  const [ordem, setOrdem] = useState(defaultSort), [marcadas, marcar] = useValor(selectedKeys, defaultSelectedKeys, onSelectionChange), corpo = useRef<HTMLTableSectionElement>(null), todas = useRef<HTMLButtonElement>(null), lugares = useRef(new Map<string, number>());
  const chaveDe = (row: T) => (typeof rowKey === "function" ? rowKey(row) : String(row[rowKey]));
  const linhas = useMemo(() => (ordem ? [...rows].sort((a, b) => comparar(a[ordem.key], b[ordem.key], ordem.direction === "asc" ? 1 : -1)) : rows), [rows, ordem]);
  const conjunto = new Set(marcadas), chaves = linhas.map(chaveDe), quantas = chaves.filter(c => conjunto.has(c)).length, resumo = `${quantas} ${quantas === 1 ? "selecionada" : "selecionadas"}`;

  // Ao ordenar, cada linha vai de onde estava até o lugar novo.
  useIsoLayoutEffect(() => {
    const trs = [...corpo.current!.querySelectorAll<HTMLElement>("tr[data-key]")], antes = lugares.current;
    deslizar(trs.map(tr => [tr, (antes.get(tr.dataset.key!) ?? tr.offsetTop) - tr.offsetTop]));
    lugares.current = new Map(trs.map(tr => [tr.dataset.key!, tr.offsetTop]));
  }, [chaves.join("\n")]);

  const ordenar = (key: string) => { const nova: SortState = { key, direction: ordem?.key === key && ordem.direction === "asc" ? "desc" : "asc" }; setOrdem(nova); onSortChange?.(nova); };
  // As que não estão à vista continuam escolhidas.
  const alternarTodas = () => marcar(quantas === chaves.length ? marcadas.filter(m => !chaves.includes(m)) : [...marcadas, ...chaves.filter(c => !conjunto.has(c))]);
  return (
    <div className={styles.raiz}>
      <div className={styles.rola}>
        <table role="table" className={styles.tabela}>
          <caption className={leitor.srOnly}>{caption}</caption>
          <colgroup>{selectable ? <col className={styles.escolha} /> : null}{columns.map(c => <col key={c.key} style={{ width: c.width }} />)}</colgroup>
          <thead role="rowgroup">
            <tr role="row">
              {selectable ? <th scope="col" role="columnheader" className={styles.caixa}><Checkbox ref={todas} aria-label="Selecionar todas as linhas" disabled={!chaves.length} checked={quantas > 0 && (quantas === chaves.length || "indeterminate")} onCheckedChange={alternarTodas} /></th> : null}
              {columns.map(c => {
                const esta = ordem?.key === c.key ? ordem.direction : undefined;
                return (
                  <th key={c.key} scope="col" role="columnheader" data-numero={c.numeric || undefined} aria-sort={c.sortable ? esta === "asc" ? "ascending" : esta === "desc" ? "descending" : "none" : undefined}>
                    {c.sortable ? <button type="button" className={styles.ordenar} data-ordem={esta} aria-label={`Ordenar por ${c.label}${esta ? `, agora ${esta === "asc" ? "crescente" : "decrescente"}` : ""}`} onClick={() => ordenar(c.key)}><span>{c.label}</span><ArrowUp {...traco} size={14} /></button> : c.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody ref={corpo} role="rowgroup">
            {linhas.length ? linhas.map((row, i) => {
              const chave = chaves[i]!, marcada = selectable && conjunto.has(chave), primeira = columns[0];
              return (
                <tr key={chave} role="row" data-key={chave} data-marcada={marcada || undefined}>
                  {selectable ? <td role="cell" className={styles.caixa}><Checkbox aria-label={`Selecionar ${String((primeira && row[primeira.key]) ?? chave)}`} checked={marcada} onCheckedChange={() => marcar(marcada ? marcadas.filter(m => m !== chave) : [...marcadas, chave])} /></td> : null}
                  {columns.map(c => <td key={c.key} role="cell" data-numero={c.numeric || undefined}>{c.render ? c.render(row[c.key], row) : row[c.key] as ReactNode}</td>)}
                </tr>
              );
            }) : <tr role="row"><td role="cell" className={styles.vazio} colSpan={columns.length + Number(selectable)}>{emptyMessage}</td></tr>}
          </tbody>
        </table>
      </div>
      {linhas.length ? (
        <div className={styles.pe}>
          <span data-marcadas={quantas ? "" : undefined}>{quantas ? resumo : `${linhas.length.toLocaleString("pt-BR")} ${linhas.length === 1 ? itemName.one : itemName.other}`}</span>
          {quantas ? <Button variant="ghost" size="sm" onClick={() => { marcar([]); todas.current?.focus(); }}>Limpar seleção</Button> : null}
        </div>
      ) : null}
      {selectable ? <p className={leitor.srOnly} role="status">{quantas ? `${quantas} de ${linhas.length} ${linhas.length === 1 ? "selecionada" : "selecionadas"}` : ""}</p> : null}
    </div>
  );
}

export default SortableDataTable;
