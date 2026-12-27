"use client";

import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import { ArrowUp } from "lucide-react";
import {
  memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore,
  type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode,
} from "react";
import { dataState } from "../../estados/dados";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Button } from "../button/Button";
import { exibir } from "./exibir";
import { ordenar, type Sort } from "./ordenar";
import { selecionar } from "./selecao";
import { deslizar } from "../../pecas/deslizar";
import { sentinela, tingido, useGrudar } from "../../pecas/grudar";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Vao } from "../../pecas/Vao";
import { useVidro } from "../../pecas/vidro";
import styles from "./data-table.module.css";

export type { Sort };

export interface Column<T> {
  key: string;
  header: string;
  /** Valor usado para ordenar e, sem `cell`, para exibir. Padrão: row[key]. */
  value?: (row: T) => unknown;
  cell?: (row: T) => ReactNode;
  /** Número em px, ou texto em px ou rem. Outras unidades contam como 120 px na largura mínima. */
  width?: number | string;
  sortable?: boolean;
  align?: "start" | "end";
}

export interface DataTableLabels {
  loading: string; loadError: string; refreshError: string; retry: string;
  selectAll: string; actions: string; selectRow: (name: string) => string;
}
const defaultLabels: DataTableLabels = {
  loading: "Carregando…", loadError: "Não foi possível carregar os dados. Tente de novo em instantes.",
  refreshError: "Não foi possível atualizar os dados.",
  retry: "Tentar de novo", selectAll: "Selecionar todas", actions: "Ações", selectRow: name => `Selecionar ${name}`,
};

// Densidade definida na página (data-density no <html>), quando a tabela não recebe a propriedade.
const watchDensity = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-density"] });
  return () => observer.disconnect();
};
const pageDensity = () => (document.documentElement.dataset.density === "compact" ? "compact" : "comfortable");

// Em toque, o botão tem 44 px; numa linha menor, ele cobriria a de baixo e acionaria o registro errado.
const touch = () => window.matchMedia?.("(pointer: coarse)");
const watchTouch = (onChange: () => void) => {
  const query = touch();
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
};
const isTouch = () => touch()?.matches ?? false;

// Texto cortado aparece inteiro sob o ponteiro. Não atende teclado nem toque: a documentação pede largura suficiente.
const revealCut = ({ currentTarget: node }: PointerEvent<HTMLElement>) => {
  if (node.scrollWidth > node.clientWidth) node.title = node.textContent ?? ""; else node.removeAttribute("title");
};

export interface DataTableProps<T> {
  label: string;
  /** Mantenha a mesma referência entre renders (fora do componente ou em useMemo). */
  columns: Column<T>[];
  rows: T[] | undefined;
  getRowId: (row: T) => string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  sort?: Sort;
  defaultSort?: Sort;
  onSortChange?: (sort: Sort) => void;
  manualSort?: boolean;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  rowActions?: (row: T) => ReactNode;
  /** Largura da coluna de ações, em px. */
  actionsWidth?: number;
  labels?: Partial<DataTableLabels>;
  onEndReached?: () => void;
  height?: number;
  density?: "comfortable" | "compact";
  emptyMessage?: ReactNode;
}

const valueOf = <T,>(column: Column<T>, row: T) => (column.value ? column.value(row) : (row as Record<string, unknown>)[column.key]);
const none: string[] = [];
/** Classe própria: um seletor por tipo pegaria também as caixas que o sistema põe nas células. */
const caixa = `${toque.toque} ${styles.caixa}`;
const minOf = ({ width }: Column<never>) => (typeof width === "number" ? `${width}px` : /^[\d.]+(px|rem)$/.test(width ?? "") ? width! : "120px");

export function DataTable<T>({
  label, columns, rows, getRowId, loading = false, error, onRetry, sort: sortProp, defaultSort = null, onSortChange,
  manualSort = false, selectable = false, selectedIds, onSelectedIdsChange, rowActions, onEndReached,
  actionsWidth = 120, labels, height = 480, density: densityProp, emptyMessage = "Nada por aqui ainda",
}: DataTableProps<T>) {
  const { status, refreshError } = dataState({ rows, loading, error });
  const inherited = useSyncExternalStore(watchDensity, pageDensity, () => "comfortable" as const);
  const density = densityProp ?? inherited;
  const text = { ...defaultLabels, ...labels };
  const [ownSort, setOwnSort] = useState<Sort>(defaultSort);
  const sort = sortProp === undefined ? ownSort : sortProp;
  const [ownSelected, setOwnSelected] = useState<string[]>(none);
  const selected = selectedIds ?? ownSelected;
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const sorted = useMemo(() => {
    const column = sort && columns.find(c => c.key === sort.key);
    if (!rows || manualSort || !sort || !column) return rows ?? [];
    return ordenar(rows, row => valueOf(column, row), sort.dir);
  }, [rows, columns, sort, manualSort]);
  const ids = useMemo(() => sorted.map(getRowId), [sorted, getRowId]);

  const changeSelected = useCallback((next: string[]) => {
    setOwnSelected(next);
    onSelectedIdsChange?.(next);
  }, [onSelectedIdsChange]);

  // Ids que sumiram numa atualização saem da seleção. Antes do primeiro dado, ou com falha, não se apaga nada.
  const hadRows = useRef(false);
  // O último pedido de limpeza: quem guarda ids de outras páginas os devolve, e pedir de novo entraria em laço.
  const purged = useRef("[]");
  useEffect(() => {
    if (rows?.length) hadRows.current = true;
    if (!rows || !hadRows.current || loading || error) return;
    const present = new Set(ids);
    const gone = selected.filter(id => !present.has(id));
    const key = JSON.stringify(gone);
    if (key === purged.current) return;
    purged.current = key;
    if (gone.length) changeSelected(selected.filter(id => present.has(id)));
  }, [rows, ids, loading, error, selected, changeSelected]);

  const coarse = useSyncExternalStore(watchTouch, isTouch, () => false);
  const rowHeight = density === "compact" && !coarse ? 36 : 44;
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const pendingFocus = useRef<number | null>(null);
  const semVista = useRef(0); // quanto o cabeçalho grudado e uma barra flutuante tiram da altura à vista
  const activeIndex = Math.min(active, Math.max(0, sorted.length - 1));
  const virtualizer = useVirtualizer({
    count: sorted.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => rowHeight,
    overscan: 8,
    scrollPaddingEnd: semVista.current,
    initialRect: { width: 0, height },
    getItemKey: index => ids[index]!,
    // A linha ativa fica sempre desenhada, para o foco não se perder ao rolar.
    rangeExtractor: range => [...new Set([activeIndex, ...defaultRangeExtractor(range)])].filter(i => i < range.count).sort((a, b) => a - b),
  });
  useIsoLayoutEffect(() => { virtualizer.measure(); }, [rowHeight, virtualizer]);
  const items = virtualizer.getVirtualItems();

  // Ao ordenar, as linhas à vista deslizam do lugar antigo ao novo, pela conta do virtualizador. Nenhuma outra mudança move linha.
  const corpo = useRef<HTMLDivElement>(null);
  const anterior = useRef<{ ids: string[]; rows: T[] | undefined; sort: Sort; range: typeof virtualizer.range; rowHeight: number; loading: boolean } | null>(null);
  const pendente = useRef(false);
  const deslizando = useRef<Animation[]>([]);
  useIsoLayoutEffect(() => {
    const antes = anterior.current, { range } = virtualizer; // só o que está à vista, sem a folga nem a linha ativa
    anterior.current = { ids, rows, sort, range, rowHeight, loading };
    if (!antes?.range || !range || !corpo.current) { pendente.current = false; return; }
    if (sort?.key !== antes.sort?.key || sort?.dir !== antes.sort?.dir) pendente.current = true;
    else if (ids === antes.ids && antes.loading && !loading) pendente.current = false; // a carga terminou sem linhas novas
    if (!pendente.current || ids === antes.ids) return;
    const era = new Map(antes.ids.slice(antes.range.startIndex, antes.range.endIndex + 1).map((id, i) => [id, i + antes.range!.startIndex]));
    const ficam = new Set<Element>(), movimentos: [HTMLElement, number][] = [];
    for (const node of corpo.current.children as HTMLCollectionOf<HTMLElement>) {
      const agora = Number(node.dataset.index), de = era.get(ids[agora]!);
      if (de === undefined || agora < range.startIndex || agora > range.endIndex) continue;
      ficam.add(node);
      if (de !== agora) movimentos.push([node, (de - agora) * rowHeight]);
    }
    // Com manualSort, a seta muda antes, e as linhas chegam depois.
    if (!manualSort || movimentos.length || (!loading && (antes.loading || rows !== antes.rows))) pendente.current = false;
    // Com menos da metade à vista nos dois lados, o olho não acompanha: a troca é seca.
    const desliza = rowHeight === antes.rowHeight && ficam.size * 2 >= range.endIndex - range.startIndex + 1;
    // Um deslize antigo numa linha que não continua à vista a deixaria fora do lugar.
    deslizando.current = deslizando.current.filter(a => {
      const segue = desliza && a.playState !== "finished" && ficam.has((a.effect as KeyframeEffect).target!);
      if (!segue) a.cancel();
      return segue;
    });
    if (desliza) deslizando.current.push(...deslizar(movimentos));
  });

  const reached = useRef<string | null>(null);
  const last = items.at(-1)?.index ?? -1;
  // O intervalo visível, sem a linha ativa que fica sempre desenhada.
  const endZone = sorted.length > 0 && (virtualizer.range?.endIndex ?? last) >= sorted.length - 5;
  const page = `${sorted.length}:${ids.at(-1)}`;
  useEffect(() => {
    if (error || !endZone) { reached.current = null; return; }
    if (!onEndReached || loading || reached.current === page) return;
    reached.current = page;
    onEndReached();
  }, [endZone, page, loading, error, onEndReached]);

  useIsoLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    const node = scroller.current?.querySelector<HTMLElement>(`[data-index="${pendingFocus.current}"]`);
    if (!node) return;
    pendingFocus.current = null;
    node.focus();
    // Ao focar, o navegador não conta o scroll-padding, e a linha pararia embaixo de uma barra que flutua sobre a tabela.
    node.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  });

  const anchor = useRef<string | null>(null);
  const latest = useRef({ ids, selected });
  useIsoLayoutEffect(() => { latest.current = { ids, selected }; });
  const toggle = useCallback((id: string, range: boolean) => {
    changeSelected(selecionar(latest.current.selected, latest.current.ids, id, range ? anchor.current : null));
    anchor.current = id;
  }, [changeSelected]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (!row || row !== event.target) return;
    const index = Number(row.dataset.index);
    if (event.key === " " && selectable) { event.preventDefault(); toggle(ids[index]!, event.shiftKey); return; }
    const page = Math.max(1, Math.floor(height / rowHeight) - 1);
    const next = ({ ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: sorted.length - 1, PageDown: index + page, PageUp: index - page } as Record<string, number>)[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = Math.min(Math.max(next, 0), sorted.length - 1);
    pendingFocus.current = target;
    const rolo = scroller.current!;
    semVista.current = (rolo.querySelector<HTMLElement>("[role=row]")?.offsetHeight ?? 0) + (parseFloat(getComputedStyle(rolo).scrollPaddingBottom) || 0);
    virtualizer.setOptions({ ...virtualizer.options, scrollPaddingEnd: semVista.current });
    virtualizer.scrollToIndex(target);
    setActive(target);
  };

  const sortBy = (key: string) => {
    const next: Sort = { key, dir: sort?.key === key && sort.dir === "asc" ? "desc" : "asc" };
    setOwnSort(next);
    onSortChange?.(next);
  };

  // "Tentar de novo" some ao ser acionado; sem isto, o foco cairia no <body>.
  const root = useRef<HTMLDivElement>(null);
  const retried = useRef(false);
  const retry = onRetry && (() => { retried.current = true; onRetry(); });
  const failed = Boolean(refreshError);
  // Cada falha recria a mensagem: reaberta no meio da saída, o mesmo texto não seria lido de novo.
  const [falha, setFalha] = useState({ failed, vez: 0 });
  if (falha.failed !== failed) setFalha({ failed, vez: falha.vez + 1 });
  useIsoLayoutEffect(() => {
    if (!retried.current) return;
    const focused = document.activeElement;
    // Dentro da mensagem que fecha (inert), o navegador só tira o foco no quadro seguinte.
    const perdido = focused === document.body || Boolean(focused?.closest("[inert]"));
    if (perdido) root.current?.focus({ preventScroll: true });
    if (perdido || !root.current?.contains(focused)) retried.current = false;
  }, [status, failed]);

  // Primeiro filho da raiz nos dois retornos, para o React manter o mesmo nó: leitores de tela ignoram uma região que já nasce com texto.
  const message = status === "loading" ? text.loading : status === "empty" ? emptyMessage : null;
  const regiao = useRef<HTMLDivElement>(null);
  useGuardarFoco(regiao, root);
  // Na mensagem não há cabeçalho: ele só existe com linhas.
  const cabecalho = useRef<HTMLDivElement>(null), marca = useRef<HTMLDivElement>(null), vidro = useVidro();
  useGrudar(cabecalho, marca, "top", { avisar: false, chave: status === "loading" || status === "error" || status === "empty" });
  const live = <div ref={regiao} role="status" className={message ? undefined : leitor.srOnly}>{message}</div>;

  if (status === "loading" || status === "error" || status === "empty") {
    return (
      <div ref={root} tabIndex={-1} className={styles.message} style={status === "empty" ? { minHeight: height } : { height }} data-state={status} data-density={density === "compact" ? "compact" : undefined}>
        {live}
        {status === "error" ? (
          <>
            <p role="alert">{text.loadError}</p>
            {retry ? <Button variant="secondary" onClick={retry}>{text.retry}</Button> : null}
          </>
        ) : null}
      </div>
    );
  }

  const template = [
    selectable ? "44px" : null,
    ...columns.map(c => (typeof c.width === "number" ? `${c.width}px` : (c.width ?? "minmax(120px, 1fr)"))),
    rowActions ? `${actionsWidth}px` : null,
  ].filter(Boolean).join(" ");
  const minWidth = `calc(${[selectable ? "44px" : null, ...columns.map(minOf), rowActions ? `${actionsWidth}px` : null].filter(Boolean).join(" + ")})`;
  const allSelected = ids.length > 0 && ids.every(id => selectedSet.has(id));

  return (
    <div ref={root} tabIndex={-1} className={styles.wrapper} data-state={status} data-density={density === "compact" ? "compact" : undefined}>
      {live}
      <div role="alert">
        <Vao open={failed}>
          <div key={falha.vez} className={styles.refreshError}>
            {text.refreshError} {retry ? <Button size="sm" variant="ghost" onClick={retry}>{text.retry}</Button> : null}
          </div>
        </Vao>
      </div>
      <div
        ref={scroller} className={styles.scroller} style={{ height, "--row": `${rowHeight}px`, "--min-width": minWidth } as CSSProperties}
        role="grid" aria-label={label} aria-rowcount={sorted.length + 1} aria-busy={status === "refreshing" || undefined}
        aria-multiselectable={selectable || undefined} onKeyDown={onKeyDown}
      >
        <div ref={marca} {...sentinela("top")} />
        <div ref={cabecalho} className={`${vidro.barra} ${tingido} ${styles.head}`} data-depth={vidro.atributos["data-depth"]} data-livre="" role="row" aria-rowindex={1} style={{ gridTemplateColumns: template }}>
          {selectable ? (
            <div className={`${styles.cell} ${styles.selecao}`} role="columnheader">
              <input
                type="checkbox" className={caixa} aria-label={text.selectAll} checked={allSelected}
                ref={node => { if (node) node.indeterminate = !allSelected && selected.length > 0; }}
                onChange={() => changeSelected(allSelected ? [] : ids)}
              />
            </div>
          ) : null}
          {columns.map(column => {
            const direction = sort?.key === column.key ? sort.dir : null;
            const sortable = column.sortable !== false;
            return (
              <div
                key={column.key} className={styles.cell} role="columnheader" data-align={column.align}
                aria-sort={!sortable ? undefined : direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
              >
                {sortable ? (
                  <button type="button" className={`${toque.toque} ${styles.sort}`} onClick={() => sortBy(column.key)}>
                    <span className={styles.text} onPointerEnter={revealCut}>{column.header}</span>
                    <ArrowUp size={14} {...traco} />
                  </button>
                ) : <span className={styles.text} onPointerEnter={revealCut}>{column.header}</span>}
              </div>
            );
          })}
          {rowActions ? <div className={styles.cell} role="columnheader" aria-label={text.actions} /> : null}
        </div>
        <div ref={corpo} className={styles.body} role="rowgroup" style={{ height: virtualizer.getTotalSize() }}>
          {items.map(item => (
            <MemoRow
              key={item.key} row={sorted[item.index]!} id={ids[item.index]!} index={item.index} start={item.start}
              columns={columns as Column<unknown>[]} template={template} selectable={selectable}
              selected={selectedSet.has(ids[item.index]!)} tabbable={item.index === activeIndex}
              toggle={toggle} selectLabel={labels?.selectRow ?? defaultLabels.selectRow} rowActions={rowActions as ((row: unknown) => ReactNode) | undefined} onFocusRow={setActive}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface RowProps {
  row: unknown; id: string; index: number; start: number; columns: Column<unknown>[]; template: string;
  selectable: boolean; selected: boolean; tabbable: boolean;
  toggle: (id: string, range: boolean) => void;
  selectLabel: (name: string) => string;
  rowActions?: (row: unknown) => ReactNode;
  onFocusRow: (index: number) => void;
}

const MemoRow = memo(function Row({ row, id, index, start, columns, template, selectable, selected, tabbable, toggle, selectLabel, rowActions, onFocusRow }: RowProps) {
  const first = columns[0];
  const node = useRef<HTMLDivElement>(null);
  // Só a linha ativa fica no caminho do Tab; senão, sair da tabela custaria um Tab por controle de cada linha.
  // shortcut: ajusta só quando a linha redesenha; usar MutationObserver se surgirem controles que mudam sozinhos.
  useIsoLayoutEffect(() => {
    node.current!.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]").forEach(control => {
      const saved = control.dataset.gTab;
      if (!tabbable && saved === undefined) {
        control.dataset.gTab = control.getAttribute("tabindex") ?? "";
        control.tabIndex = -1;
      } else if (tabbable && saved !== undefined) {
        delete control.dataset.gTab;
        if (saved) control.setAttribute("tabindex", saved); else control.removeAttribute("tabindex");
      }
    });
  });
  return (
    <div
      ref={node}
      className={styles.row} role="row" aria-rowindex={index + 2} aria-selected={selectable ? selected : undefined}
      data-index={index} data-row-id={id} tabIndex={tabbable ? 0 : -1} onFocus={() => onFocusRow(index)}
      style={{ gridTemplateColumns: template, transform: `translateY(${start}px)` }}
    >
      {selectable ? (
        <div className={`${styles.cell} ${styles.selecao}`} role="gridcell">
          <input
            type="checkbox" className={caixa} checked={selected} aria-label={selectLabel((first && exibir(valueOf(first, row))) || id)}
            onChange={() => {}} onClick={(event: MouseEvent) => toggle(id, event.shiftKey)}
          />
        </div>
      ) : null}
      {columns.map(column => {
        const conteudo = column.cell ? column.cell(row) : (exibir(valueOf(column, row)) ?? "");
        return (
          <div key={column.key} className={column === first ? `${styles.cell} ${styles.main}` : styles.cell} role="gridcell" data-align={column.align}>
            <span className={styles.text} onPointerEnter={revealCut}>{conteudo === "" ? "–" : conteudo}</span>
          </div>
        );
      })}
      {rowActions ? <div className={`${styles.cell} ${styles.actions}`} role="gridcell">{rowActions(row)}</div> : null}
    </div>
  );
});
