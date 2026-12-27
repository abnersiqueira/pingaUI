"use client";

import { ArrowUp, ChevronRight, ChevronsDownUp, ChevronsUpDown, RotateCcw } from "lucide-react";
import { forwardRef, useEffect, useMemo, useRef, useState, type CSSProperties, type ForwardedRef, type KeyboardEvent, type ReactElement, type ReactNode, type Ref } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { deslizar } from "../../pecas/deslizar";
import { traco } from "../../pecas/icone";
import indicador from "../../pecas/indicador.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import { Button } from "../button/Button";
import { Checkbox } from "../checkbox/checkbox";
import { collectExpandableIds, conhecidas, escolher, filhosDe, planificar, type Baixadas, type Linha } from "./linhas";
import styles from "./tree-table.module.css";

export { collectExpandableIds };

export interface TreeTableRow<T> {
  id: string;
  data: T;
  children?: TreeTableRow<T>[];
  /** Tem filhas que ainda não vieram: `loadChildren` busca ao abrir. */
  hasChildren?: boolean;
}
export interface TreeTableCellContext<T> { row: TreeTableRow<T>; depth: number; expanded: boolean }
export interface TreeTableColumn<T> {
  id: string;
  header: string;
  cell: (data: T, context: TreeTableCellContext<T>) => ReactNode;
  /** Com ela, a coluna ordena. */
  sortValue?: (data: T) => string | number;
  /** Uma medida de `grid-template-columns`. */
  width?: string;
  align?: "start" | "end";
  /** Some quando a tabela é mais estreita que isto, em px. */
  hideBelow?: number;
}
export interface TreeTableSort { columnId: string; direction: "ascending" | "descending" }
export interface TreeTableProps<T> {
  rows: TreeTableRow<T>[];
  columns: TreeTableColumn<T>[];
  label: string;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Escolher uma linha escolhe tudo o que está dentro dela. */
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  sort?: TreeTableSort | null;
  defaultSort?: TreeTableSort | null;
  onSortChange?: (sort: TreeTableSort | null) => void;
  loadChildren?: (row: TreeTableRow<T>) => Promise<TreeTableRow<T>[]>;
  /** O nome da linha para leitores de tela. Sem ele, o texto da primeira coluna. */
  rowLabel?: (data: T) => string;
  /** Enter na linha. Sem ele, Enter abre e fecha. */
  onRowActivate?: (row: TreeTableRow<T>) => void;
  maxHeight?: number | string;
  emptyState?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const ordemDaColuna = (sort: TreeTableSort | null, id: string) => (sort?.columnId === id ? sort.direction : undefined);

function TreeTableInner<T>({ rows, columns, label, expanded, defaultExpanded = [], onExpandedChange, selectable = false, selected, defaultSelected = [], onSelectedChange, sort, defaultSort = null, onSortChange, loadChildren, rowLabel, onRowActivate, maxHeight, emptyState, className }: TreeTableProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const [abertas, mudarAbertas] = useValor(expanded, defaultExpanded, onExpandedChange), [marcadas, mudarMarcadas] = useValor(selected, defaultSelected, onSelectedChange), [ordem, mudarOrdem] = useValor<TreeTableSort | null>(sort, defaultSort, onSortChange);
  const [baixadas, setBaixadas] = useState<Baixadas<T>>({}), [espera, setEspera] = useState<Record<string, "carregando" | "falhou">>({}), [foco, setFoco] = useState<string>(), [largura, setLargura] = useState(Infinity), [aviso, setAviso] = useState("");
  const caixa = useRef<HTMLDivElement>(null), grade = useRef<HTMLDivElement>(null), lugares = useRef(new Map<string, number>());
  const conjunto = useMemo(() => new Set(abertas), [abertas]), escolhidas = new Set(marcadas), visiveis = columns.filter(c => !c.hideBelow || largura >= c.hideBelow);
  const linhas = useMemo(() => planificar(rows, conjunto, baixadas, ordem, columns), [rows, conjunto, baixadas, ordem, columns]);
  const abrem = collectExpandableIds(rows, baixadas), tudoAberto = abrem.length > 0 && abrem.every(id => conjunto.has(id)), atual = linhas.some(l => l.row.id === foco) ? foco : linhas[0]?.row.id;

  useIsoLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined" || !caixa.current) return;
    const el = caixa.current, olho = new ResizeObserver(() => setLargura(el.clientWidth));
    setLargura(el.clientWidth || Infinity);
    olho.observe(el);
    return () => olho.disconnect();
  }, []);

  // Abrir, fechar ou ordenar leva cada linha de onde estava até o lugar novo.
  const nos = () => [...grade.current!.querySelectorAll<HTMLElement>("[data-linha]")];
  useIsoLayoutEffect(() => {
    const antes = lugares.current, todas = nos();
    deslizar(todas.filter(n => antes.has(n.dataset.linha!)).map(n => [n, antes.get(n.dataset.linha!)! - n.offsetTop]));
    if (antes.size) for (const n of todas) if (!antes.has(n.dataset.linha!)) n.dataset.nova = "";
    lugares.current = new Map(todas.map(n => [n.dataset.linha!, n.offsetTop]));
  }, [linhas.map(l => l.row.id).join("\n"), espera]);

  const pedidos = useRef(new Set<string>());
  const buscar = useEvento(async (row: TreeTableRow<T>) => {
    if (pedidos.current.has(row.id)) return;
    pedidos.current.add(row.id);
    setEspera(e => ({ ...e, [row.id]: "carregando" }));
    setAviso("Carregando linhas");
    try {
      if (!loadChildren) throw new Error("Falta loadChildren");
      const novas = await loadChildren(row);
      setBaixadas(b => ({ ...b, [row.id]: novas }));
      if (escolhidas.has(row.id) && novas.length) mudarMarcadas([...marcadas, ...conhecidas(novas, {}).map(n => n.id)]);
      setEspera(({ [row.id]: _, ...resto }) => resto);
      setAviso(novas.length === 1 ? "1 linha carregada" : `${novas.length} linhas carregadas`);
    } catch {
      setEspera(e => ({ ...e, [row.id]: "falhou" }));
      setAviso("Não foi possível carregar as linhas");
    } finally { pedidos.current.delete(row.id); }
  });
  // Vale também para as que já começam abertas, ou que o app abre por fora.
  useEffect(() => { for (const { row } of linhas) if (conjunto.has(row.id) && row.hasChildren && !filhosDe(row, baixadas) && !espera[row.id]) void buscar(row); }, [linhas, conjunto, baixadas, espera, buscar]);

  const alternar = ({ row }: Linha<T>) => {
    if (conjunto.has(row.id)) { mudarAbertas(abertas.filter(a => a !== row.id)); if (espera[row.id] === "falhou") setEspera(({ [row.id]: _, ...resto }) => resto); }
    else mudarAbertas([...abertas, row.id]);
  };
  const marcar = ({ row }: Linha<T>) => mudarMarcadas(escolher(rows, baixadas, marcadas, row.id, !escolhidas.has(row.id)));
  const focar = (i: number) => { const l = linhas[i]; if (!l) return; setFoco(l.row.id); nos()[i]?.focus(); };
  const teclar = (event: KeyboardEvent<HTMLElement>, i: number) => {
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return;
    const l = linhas[i]!, aberta = conjunto.has(l.row.id);
    const fazer: (() => void) | undefined = {
      ArrowDown: () => focar(i + 1), ArrowUp: () => focar(i - 1), Home: () => focar(0), End: () => focar(linhas.length - 1),
      ArrowRight: () => { if (l.abre && !aberta) alternar(l); else if (l.abre && linhas[i + 1]?.pai === l.row.id) focar(i + 1); },
      ArrowLeft: () => { if (l.abre && aberta) alternar(l); else if (l.pai) focar(linhas.findIndex(o => o.row.id === l.pai)); },
      " ": () => { if (selectable) marcar(l); else if (l.abre) alternar(l); },
      Enter: () => { if (onRowActivate) onRowActivate(l.row); else if (l.abre) alternar(l); },
    }[event.key];
    if (fazer) { event.preventDefault(); fazer(); }
  };
  const ordenar = (id: string) => { const esta = ordemDaColuna(ordem, id); mudarOrdem(esta === "descending" ? null : { columnId: id, direction: esta ? "descending" : "ascending" }); };

  const todas = conhecidas(rows, baixadas), quantas = todas.filter(r => escolhidas.has(r.id)).length;
  const nome = (l: Linha<T>) => rowLabel?.(l.row.data) ?? (v => (typeof v === "string" || typeof v === "number" ? String(v) : l.row.id))(columns[0]?.cell(l.row.data, { row: l.row, depth: l.nivel, expanded: conjunto.has(l.row.id) }));
  const colunas = [selectable ? "44px" : "", ...visiveis.map((c, i) => c.width ?? (i ? "minmax(0, 1fr)" : "minmax(0, 2fr)"))].filter(Boolean).join(" ");
  return (
    <div ref={ref} className={juntar(styles.raiz, className)}>
      <div ref={caixa} className={styles.rola} style={{ maxHeight }}>
        <div ref={grade} className={styles.grade} role="treegrid" aria-label={label} aria-multiselectable={selectable || undefined} aria-rowcount={linhas.length + 1} aria-busy={Object.values(espera).includes("carregando") || undefined} style={{ "--_colunas": colunas } as CSSProperties}>
          <div className={`${styles.linha} ${styles.topo}`} role="row">
            {selectable ? <div role="columnheader" className={styles.caixa}><Checkbox aria-label="Selecionar todas as linhas" disabled={!todas.length} checked={quantas > 0 && (quantas === todas.length || "indeterminate")} onCheckedChange={() => mudarMarcadas(quantas === todas.length ? [] : todas.map(r => r.id))} /></div> : null}
            {visiveis.map((c, i) => {
              const esta = ordemDaColuna(ordem, c.id), dizer = esta === "ascending" ? "crescente" : "decrescente";
              return (
                <div key={c.id} role="columnheader" className={styles.celula} data-fim={c.align === "end" || undefined} aria-sort={c.sortValue ? esta ?? "none" : undefined}>
                  {i === 0 && abrem.length ? <button type="button" className={styles.seta} aria-label={tudoAberto ? "Recolher tudo" : "Expandir tudo"} title={tudoAberto ? "Recolher tudo" : "Expandir tudo"} onClick={() => mudarAbertas(tudoAberto ? [] : abrem)}>{tudoAberto ? <ChevronsDownUp {...traco} size={16} /> : <ChevronsUpDown {...traco} size={16} />}</button> : null}
                  {c.sortValue ? <button type="button" className={styles.ordenar} data-ordem={esta} aria-label={`Ordenar por ${c.header}${esta ? `, agora ${dizer}` : ""}`} onClick={() => ordenar(c.id)}><span>{c.header}</span><ArrowUp {...traco} size={14} /></button> : <span className={styles.nome} data-solto={i === 0 && !abrem.length ? "" : undefined}>{c.header}</span>}
                </div>
              );
            })}
          </div>
          {linhas.map((l, i) => {
            const { id } = l.row, aberta = l.abre && conjunto.has(id), marcada = escolhidas.has(id), estado = aberta ? espera[id] : undefined, falta = estado && !filhosDe(l.row, baixadas);
            const parte = !marcada && selectable && conhecidas(filhosDe(l.row, baixadas) ?? [], baixadas).some(r => escolhidas.has(r.id));
            return [
              <div
                key={id} role="row" className={styles.linha} data-linha={id} data-marcada={marcada && selectable ? "" : undefined} style={{ "--_nivel": l.nivel } as CSSProperties} tabIndex={id === atual ? 0 : -1} aria-rowindex={i + 2}
                aria-level={l.nivel + 1} aria-posinset={l.lugar} aria-setsize={l.total} aria-expanded={l.abre ? aberta : undefined} aria-selected={selectable ? marcada : undefined} onFocus={() => setFoco(id)} onKeyDown={event => teclar(event, i)}
              >
                {selectable ? <div role="gridcell" className={styles.caixa}><Checkbox tabIndex={-1} aria-label={`Selecionar ${nome(l)}`} checked={marcada || (parte && "indeterminate")} onCheckedChange={() => marcar(l)} /></div> : null}
                {visiveis.map((c, j) => (
                  <div key={c.id} role="gridcell" className={styles.celula} data-arvore={j ? undefined : ""} data-fim={c.align === "end" || undefined}>
                    {j === 0 && l.abre ? <button type="button" className={styles.seta} tabIndex={-1} aria-hidden="true" onClick={() => { alternar(l); focar(i); }}><ChevronRight {...traco} size={16} /></button> : null}
                    <span className={styles.nome} data-solto={j === 0 && !l.abre ? "" : undefined}>{c.cell(l.row.data, { row: l.row, depth: l.nivel, expanded: aberta })}</span>
                  </div>
                ))}
              </div>,
              falta ? (
                <div key={`${id}-espera`} role="row" className={styles.linha} data-linha={`${id}-espera`} aria-level={l.nivel + 2} style={{ "--_nivel": l.nivel + 1 } as CSSProperties}>
                  {selectable ? <div role="gridcell" /> : null}
                  <div role="gridcell" aria-colspan={visiveis.length} className={`${styles.celula} ${styles.aviso}`} data-arvore="">
                    <span className={styles.nome} data-solto="">
                      {estado === "falhou" ? <><span data-falhou="">Não carregou</span><Button variant="ghost" size="sm" onClick={() => void buscar(l.row)}><RotateCcw {...traco} size={14} />Tentar de novo</Button></> : <><span className={indicador.spinner} data-spinning="" style={{ "--_giro": "14px" } as CSSProperties} aria-hidden="true" />Carregando…</>}
                    </span>
                  </div>
                </div>
              ) : null,
            ];
          })}
          {linhas.length ? null : <div role="row" className={styles.vazio}><div role="gridcell" aria-colspan={visiveis.length + Number(selectable)}>{emptyState ?? "Nenhuma linha para mostrar"}</div></div>}
        </div>
      </div>
      <p className={leitor.srOnly} role="status">{aviso}</p>
    </div>
  );
}

export const TreeTable = forwardRef(TreeTableInner) as <T>(props: TreeTableProps<T>) => ReactElement;

export default TreeTable;
