"use client";

import * as Popover from "@radix-ui/react-popover";
import { defaultRangeExtractor, useVirtualizer, type Range } from "@tanstack/react-virtual";
import { Plus } from "lucide-react";
import {
  forwardRef, memo, useEffect, useId, useImperativeHandle, useMemo, useRef, useState,
  type CSSProperties, type ForwardedRef, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode, type RefAttributes, type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { dataState } from "../../estados/dados";
import { useEsc } from "../../ganchos/useEsc";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { juntar, type Appearance } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import camadaCss from "../../pecas/camada.module.css";
import { traco } from "../../pecas/icone";
import painel from "../../pecas/painel.module.css";
import { useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import styles from "./data-grid.module.css";
import { Editor, type Entrada, type Rumo } from "./Editor";
import { comFormula, deTsv, paraTsv, semFormula } from "./tsv";
import { conteudoDe, useMudancas, type Conteudo, type DataGridChange, type DataGridFailure, type DataGridSave, type DataGridSource, type Mudanca, type Nota } from "./useMudancas";
import { copiar, ler, mostrar, paraPlanilha, valorVazio, type DataGridColumnType } from "./valores";

export type { DataGridChange, DataGridColumnType, DataGridFailure, DataGridSource };

export interface DataGridCell<T> { value: unknown; row: T; /** O valor como a coluna o escreve. */ text: string }
export interface DataGridEditor<T> extends DataGridCell<T> {
  label: string;
  /** A tecla que abriu o editor, quando a pessoa começou a digitar por cima. */
  initialText?: string;
  /** Valida, salva e fecha. */
  commit: (value: unknown) => void;
  cancel: () => void;
}
export interface DataGridColumn<T> {
  key: string;
  header: string;
  /** Padrão: `text`. Data é sempre `"aaaa-mm-dd"`. */
  type?: DataGridColumnType;
  /** Padrão: row[key]. */
  value?: (row: T) => unknown;
  /** As opções de `select`. */
  options?: readonly { value: string; label: string }[];
  /** Em px. Sem ela, a coluna divide a sobra. */
  width?: number;
  minWidth?: number;
  align?: "start" | "end";
  readOnly?: boolean | ((row: T) => boolean);
  /** Devolve a mensagem quando o valor não serve. */
  validate?: (value: unknown, row: T) => string | null | undefined;
  /** Como o valor aparece e é copiado, no lugar do formato do tipo. */
  format?: (value: unknown, row: T) => string;
  /** Lê o que foi digitado ou colado. `undefined` recusa. */
  parse?: (text: string, row: T) => unknown;
  render?: (cell: DataGridCell<T>) => ReactNode;
  editor?: (cell: DataGridEditor<T>) => ReactNode;
}

export interface DataGridLabels {
  loading: string; loadError: string; refreshError: string; retry: string; empty: string; addRow: string;
  /** Lido ao entrar na grade. */
  instructions: string;
  yes: string; no: string; datePlaceholder: string;
  resize: (column: string) => string;
  rows: (count: number) => string;
  selected: (count: number) => string;
  copied: (count: number) => string;
  changed: (count: number, ignored: number) => string;
  saving: (count: number) => string; saved: string;
  failed: (count: number) => string; invalid: (count: number) => string;
  next: string; discard: string;
  /** O que dizer quando o salvamento falha. A mensagem técnica não deve chegar à pessoa. */
  saveError: (error: unknown) => string;
  invalidValue: (type: DataGridColumnType) => string;
}
const n = (total: number, um: string, varios: string) => `${total.toLocaleString("pt-BR")} ${total === 1 ? um : varios}`;
const recusas: Partial<Record<DataGridColumnType, string>> = { number: "Digite um número, como 1.234,5", money: "Digite um valor, como 1.234,56", date: "Digite uma data que exista, como 31/12/2026", select: "Escolha uma das opções", checkbox: "Use Sim ou Não" };
const padrao: DataGridLabels = {
  loading: "Carregando…", loadError: "Não foi possível carregar os dados. Tente de novo em instantes.", refreshError: "Não foi possível atualizar os dados",
  retry: "Tentar de novo", empty: "Nada por aqui ainda", addRow: "Nova linha",
  instructions: "Setas andam entre as células. Enter edita. Esc e depois Tab sai da grade.",
  yes: "Sim", no: "Não", datePlaceholder: "dd/mm/aaaa",
  resize: coluna => `Largura de ${coluna}`,
  rows: total => n(total, "linha", "linhas"),
  selected: total => n(total, "célula selecionada", "células selecionadas"),
  copied: total => n(total, "célula copiada", "células copiadas"),
  changed: (total, fora) => `${n(total, "célula alterada", "células alteradas")}${fora ? `, ${n(fora, "ignorada", "ignoradas")}` : ""}`,
  saving: total => `Salvando ${n(total, "célula", "células")}…`, saved: "Alterações salvas",
  failed: total => n(total, "célula não foi salva", "células não foram salvas"),
  invalid: total => n(total, "célula com valor inválido", "células com valor inválido"),
  next: "Mostrar", discard: "Descartar",
  saveError: () => "Não foi possível salvar. Tente de novo.",
  invalidValue: tipo => recusas[tipo] ?? "Este valor não serve aqui",
};

export type DataGridPart = "scroller" | "header" | "headerCell" | "row" | "cell" | "editor" | "options" | "message" | "footer" | "state";
export interface DataGridProps<T> extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "children"> {
  label: string;
  /** Mantenha a mesma referência entre renders (fora do componente ou em useMemo). */
  columns: DataGridColumn<T>[];
  rows: T[] | undefined;
  getRowId: (row: T) => string;
  /** Atualize `rows` aqui. Com uma promessa, a célula mostra o valor novo enquanto salva. Rejeitar, ou devolver as células que falharam, guarda o que foi digitado e oferece repetir. Sem ela, tudo é só leitura. */
  onChange?: (changes: DataGridChange<T>[], source: DataGridSource) => DataGridSave;
  /** Mostra "Nova linha". Devolva o id da linha criada para levar o foco a ela. */
  onAddRow?: () => void | string | Promise<void | string>;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  emptyMessage?: ReactNode;
  freezeFirstColumn?: boolean;
  defaultColumnWidths?: Record<string, number>;
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  /** A altura da área que rola, em px. Com poucas linhas, a grade fica mais baixa. */
  maxHeight?: number;
  density?: "comfortable" | "compact";
  appearance?: Appearance;
  /** No rodapé, à direita. */
  actions?: ReactNode;
  labels?: Partial<DataGridLabels>;
  classNames?: Partial<Record<DataGridPart, string>>;
}

/** A célula ativa e a ponta oposta do intervalo. */
interface Selecao { id?: string; r: number; c: number; pr: number; pc: number }
interface Area { r0: number; r1: number; c0: number; c1: number }
interface Edicao { id: string; key: string; texto: string; tecla?: string; trava: boolean; erro?: string }

const entre = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const area = (s: Selecao): Area => ({ r0: Math.min(s.r, s.pr), r1: Math.max(s.r, s.pr), c0: Math.min(s.c, s.pc), c1: Math.max(s.c, s.pc) });
const tamanho = (a: Area) => (a.r1 - a.r0 + 1) * (a.c1 - a.c0 + 1);
/** O pedaço de uma área que passa por uma linha, em texto: a linha só redesenha quando ele muda. */
const faixa = (a: Area | null, r: number) => (a && r >= a.r0 && r <= a.r1 ? `${a.c0},${a.c1},${r === a.r0 ? "t" : ""}${r === a.r1 ? "b" : ""}` : "");
const lados = (f: string, c: number) => {
  const [c0, c1, linha] = f.split(",");
  return f && c >= Number(c0) && c <= Number(c1) ? `i ${[...linha!].join(" ")}${c === Number(c0) ? " s" : ""}${c === Number(c1) ? " e" : ""}` : undefined;
};
const valorDe = <T,>(coluna: DataGridColumn<T>, row: T) => (coluna.value ? coluna.value(row) : (row as Record<string, unknown>)[coluna.key]);
const alinhada = (c: DataGridColumn<never>) => c.align ?? (c.type === "number" || c.type === "money" ? "end" : undefined);

function Grade<T>({
  label, columns, rows, getRowId, onChange, onAddRow, loading = false, error, onRetry, emptyMessage, freezeFirstColumn: fixa = false, defaultColumnWidths, onColumnWidthsChange,
  maxHeight = 480, density, appearance = "panel", actions, labels, classNames: cn = {}, className, ...props
}: DataGridProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const t = useMemo(() => ({ ...padrao, ...labels }), [labels]);
  const { status, refreshError } = dataState({ rows, loading, error }), pronto = status === "ready" || status === "refreshing";
  const raiz = useRef<HTMLDivElement>(null), rolo = useRef<HTMLDivElement>(null), regua = useRef<HTMLDivElement>(null), celula = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => raiz.current!);
  const instrucoes = useId(), balao = useId();
  // Se o que tinha o foco some, ele volta à célula ativa; sem linhas, à grade.
  const refugio = useMemo(() => ({ get current() { return celula.current ?? raiz.current; } }) as RefObject<HTMLElement | null>, []);
  useGuardarFoco(raiz, refugio);

  const linhas = rows ?? (vazias as T[]);
  const ids = useMemo(() => linhas.map(getRowId), [linhas, getRowId]);
  const posicao = useMemo(() => new Map(ids.map((id, i) => [id, i])), [ids]);
  const ultimaL = ids.length - 1, ultimaC = columns.length - 1;
  const colunaDe = (key: string) => columns.find(c => c.key === key);
  const { notas, aplicar, voltar } = useMudancas<T>({
    valorDe: (row, key) => { const c = colunaDe(key); return c && valorDe(c, row); },
    linhaDe: id => linhas[posicao.get(id) ?? -1], onChange, textoDoErro: t.saveError,
  });

  // Medidas: a régua é um elemento escondido que lê as variáveis do CSS, em qualquer unidade.
  const [{ linha, coluna, largura }, setMedida] = useState({ linha: 40, coluna: 160, largura: 0 });
  const [ajustes, setAjustes] = useState<Record<string, number>>(defaultColumnWidths ?? {});
  useIsoLayoutEffect(() => {
    if (!pronto) return;
    const medir = () => {
      const nova = { linha: regua.current!.offsetHeight || 40, coluna: regua.current!.offsetWidth || 160, largura: rolo.current!.clientWidth };
      setMedida(m => (m.linha === nova.linha && m.coluna === nova.coluna && m.largura === nova.largura ? m : nova));
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(regua.current!);
    observador.observe(rolo.current!);
    return () => observador.disconnect();
  }, [pronto]);
  const { larguras, inicios, total } = useMemo(() => {
    const larguras = columns.map(c => Math.max(c.minWidth ?? 64, ajustes[c.key] ?? c.width ?? coluna));
    // Numa tela estreita, a coluna presa não pode tomar a grade.
    if (fixa && largura) larguras[0] = Math.min(larguras[0]!, Math.floor(largura / 2));
    const livres = columns.flatMap((c, i) => (c.width === undefined && ajustes[c.key] === undefined ? i : [])), sobra = largura - larguras.reduce((a, b) => a + b, 0);
    if (sobra > 0) livres.forEach((i, k) => { larguras[i]! += Math.floor((sobra * (k + 1)) / livres.length) - Math.floor((sobra * k) / livres.length); });
    let soma = 0;
    const inicios = larguras.map(l => (soma += l) - l);
    return { larguras, inicios, total: soma };
  }, [columns, ajustes, coluna, largura, fixa]);

  const [bruta, setSel] = useState<Selecao>({ r: 0, c: 0, pr: 0, pc: 0 });
  // A seleção segue a linha, e não o lugar: com uma linha nova acima, a edição não pode cair na vizinha.
  const sel = useMemo<Selecao>(() => {
    const c = entre(bruta.c, 0, ultimaC), lugar = bruta.id === undefined || ids[bruta.r] === bruta.id ? bruta.r : (posicao.get(bruta.id) ?? bruta.r), r = entre(lugar, 0, Math.max(0, ultimaL));
    return r === bruta.r ? { ...bruta, c, pr: entre(bruta.pr, 0, Math.max(0, ultimaL)), pc: entre(bruta.pc, 0, ultimaC) } : { id: ids[r], r, c, pr: r, pc: c };
  }, [bruta, ids, posicao, ultimaL, ultimaC]);
  const marcada = area(sel);
  // Antes do primeiro uso, nenhuma célula aparece como escolhida.
  const usada = bruta.id !== undefined;
  const [previa, setPrevia] = useState<Area | null>(null);
  const [edicaoBruta, setEdicao] = useState<Edicao | null>(null);
  const edicao = edicaoBruta && posicao.has(edicaoBruta.id) ? edicaoBruta : null;
  const [aviso, setAviso] = useState("");
  const [focada, setFocada] = useState(false);

  const comAtiva = (i: number, presa: boolean) => (range: Range) => [...new Set([...(presa ? [0] : []), i, ...defaultRangeExtractor(range)])].filter(k => k < range.count).sort((a, b) => a - b);
  // A das colunas vem antes: ela lê a rolagem, e depois de a outra trocar as linhas a leitura obrigaria o navegador a refazer o leiaute.
  const virtualC = useVirtualizer({ horizontal: true, count: columns.length, getScrollElement: () => rolo.current, estimateSize: i => larguras[i]!, overscan: 1, initialRect: { width: 1200, height: 0 }, rangeExtractor: comAtiva(sel.c, fixa) });
  const virtualL = useVirtualizer({ count: ids.length, getScrollElement: () => rolo.current, estimateSize: () => linha, overscan: 4, scrollMargin: linha, initialRect: { width: 0, height: maxHeight }, rangeExtractor: comAtiva(sel.r, false) });
  useIsoLayoutEffect(() => { virtualL.measure(); }, [linha, virtualL]);
  useIsoLayoutEffect(() => { virtualC.measure(); }, [larguras, virtualC]);
  const chaveC = virtualC.getVirtualItems().map(i => i.index).join();
  const visiveis = useMemo(() => (chaveC ? chaveC.split(",").map(Number) : []), [chaveC]);

  // Tudo tem tamanho conhecido: a conta da rolagem é direta.
  const aparecer = (r: number, c: number) => {
    const el = rolo.current;
    if (!el) return;
    const topo = r * linha, presa = fixa ? larguras[0]! : 0, inicio = inicios[c]!;
    el.scrollTop = Math.max(Math.min(el.scrollTop, topo), topo + 2 * linha - el.clientHeight);
    if (fixa && !c) return;
    // Uma coluna mais larga que a tela aparece pelo começo.
    el.scrollLeft = Math.min(Math.max(el.scrollLeft, inicio + larguras[c]! - el.clientWidth), inicio - presa);
  };
  const focar = useRef(false), rolar = useRef<[number, number] | null>(null);
  useIsoLayoutEffect(() => {
    if (rolar.current) { aparecer(...rolar.current); rolar.current = null; }
    if (focar.current && !edicao) { focar.current = false; celula.current?.focus({ preventScroll: true }); }
  });
  const ir = useEvento((r: number, c: number, estender = false) => {
    r = entre(r, 0, ultimaL); c = entre(c, 0, ultimaC);
    setSel(estender ? { ...sel, id: ids[sel.r], pr: r, pc: c } : { id: ids[r], r, c, pr: r, pc: c });
    setAviso("");
    // O editor de quem usa não sabe que o foco saiu: pode ter aberto uma camada.
    if (edicao && colunaDe(edicao.key)?.editor) setEdicao(null);
    rolar.current = [r, c];
    focar.current = true;
  });

  const presa = (c: DataGridColumn<T>, row: T) => !onChange || (typeof c.readOnly === "function" ? c.readOnly(row) : Boolean(c.readOnly));
  const notaDe = (r: number, c: number): Nota<T> | undefined => notas.get(ids[r]!)?.[columns[c]!.key];
  const conteudo = (r: number, c: number) => conteudoDe(notaDe(r, c), valorDe(columns[c]!, linhas[r]!));
  const validar = (c: DataGridColumn<T>, value: unknown, row: T): Conteudo => {
    const message = c.validate?.(value, row);
    return message ? { texto: copiar(c, value, row), message } : { value };
  };
  const interpretar = (c: DataGridColumn<T>, texto: string, row: T): Conteudo => {
    const value = ler(c, texto, row);
    return value === undefined ? { texto, message: t.invalidValue(c.type ?? "text") } : validar(c, value, row);
  };
  /** Muda uma área inteira de uma vez, pulando o que é só leitura. */
  const mudar = (a: Area, novo: (r: number, c: number) => Conteudo, source: DataGridSource, fora = 0) => {
    const mudancas: Mudanca<T>[] = [];
    for (let r = a.r0; r <= a.r1; r++) for (let c = a.c0; c <= a.c1; c++) {
      const row = linhas[r]!, col = columns[c]!;
      if (presa(col, row)) fora++; else mudancas.push({ id: ids[r]!, key: col.key, row, novo: novo(r, c) });
    }
    const feitas = aplicar(mudancas, source).length;
    if (tamanho(a) > 1 || fora) setAviso(t.changed(feitas, fora));
  };
  const alternar = (r: number, c: number) => {
    const agora = conteudo(r, c);
    mudar({ r0: r, r1: r, c0: c, c1: c }, () => validar(columns[c]!, !("value" in agora && agora.value), linhas[r]!), "edit");
  };
  const preencher = (de: Area, para: Area) => {
    const altura = de.r1 - de.r0 + 1, largo = de.c1 - de.c0 + 1;
    // Repete o que está marcado. Entre colunas diferentes, passa pelo texto, como numa colagem.
    const origem = Array.from({ length: altura }, (_, i) => Array.from({ length: largo }, (_, k) => conteudo(de.r0 + i, de.c0 + k)));
    mudar(para, (r, c) => {
      const i = (((r - de.r0) % altura) + altura) % altura, k = (((c - de.c0) % largo) + largo) % largo, v = origem[i]![k]!, col = columns[c]!, daCol = columns[de.c0 + k]!;
      const texto = "texto" in v ? v.texto : copiar(daCol, v.value, linhas[de.r0 + i]!);
      return "value" in v && daCol === col ? validar(col, v.value, linhas[r]!) : interpretar(col, texto, linhas[r]!);
    }, "fill");
  };

  const editar = (tecla?: string) => {
    const col = columns[sel.c]!, row = linhas[sel.r]!, trava = presa(col, row);
    if (col.type === "checkbox" && !col.editor) { if (!trava && tecla === undefined) alternar(sel.r, sel.c); return; }
    if (trava && tecla !== undefined) return;
    const agora = conteudo(sel.r, sel.c), texto = tecla === undefined ? ("texto" in agora ? agora.texto : trava ? mostrar(col, agora.value, row) : copiar(col, agora.value, row)) : "";
    // O campo precisa existir e ter o foco antes de a tecla escrever, e ainda dentro do toque, para o iPhone abrir o teclado.
    flushSync(() => { setSel({ ...sel, id: ids[sel.r], pr: sel.r, pc: sel.c }); setAviso(""); setEdicao({ id: ids[sel.r]!, key: col.key, texto, tecla, trava }); });
  };
  const sair = () => { setEdicao(null); focar.current = true; };
  useEsc(Boolean(edicao), sair);
  const seguir = (rumo: Rumo) => {
    if (rumo === "baixo" || rumo === "cima") return ir(sel.r + (rumo === "baixo" ? 1 : -1), sel.c);
    if (rumo === "fica" || !passar(rumo === "tras")) ir(sel.r, sel.c);
  };
  /** Tab anda pela linha e passa à seguinte. `false` no fim da grade. */
  const passar = (tras: boolean) => {
    const k = sel.r * columns.length + sel.c + (tras ? -1 : 1);
    if (k < 0 || k >= ids.length * columns.length) return false;
    ir(Math.floor(k / columns.length), k % columns.length);
    return true;
  };
  const gravar = useEvento((entrada: Entrada | null, rumo?: Rumo) => {
    if (!edicao) return;
    const col = colunaDe(edicao.key)!, row = linhas[posicao.get(edicao.id)!]!;
    if (entrada) {
      const novo = "texto" in entrada ? interpretar(col, entrada.texto, row) : validar(col, entrada.value, row);
      // Pelo teclado, a pessoa corrige ali mesmo. Se ela saiu clicando fora, o texto fica na célula, marcado.
      if (rumo && "texto" in novo) return setEdicao({ ...edicao, erro: novo.message });
      aplicar([{ id: edicao.id, key: col.key, row, novo }], "edit");
    }
    setEdicao(null);
    if (rumo) seguir(rumo);
  });
  const limparErro = useEvento(() => { if (edicao?.erro) setEdicao({ ...edicao, erro: undefined }); });

  const livre = useRef(false);
  const desfazer = (source: "undo" | "redo") => {
    const [primeiro, ...resto] = voltar(source), r = primeiro && posicao.get(primeiro.id);
    if (r !== undefined) ir(r, columns.findIndex(c => c.key === primeiro!.key));
    if (primeiro) setAviso(t.changed(resto.length + 1, 0));
  };
  const teclar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (edicao || e.target !== celula.current || e.altKey) return;
    const { key } = e, ctrl = e.ctrlKey || e.metaKey, de = e.shiftKey ? { r: sel.pr, c: sel.pc } : sel;
    const pagina = Math.max(1, Math.floor(rolo.current!.clientHeight / linha) - 2);
    if (key === "Tab") {
      // Depois do Esc, o Tab é do navegador: sem isso, ninguém sairia de 10.000 linhas pelo teclado.
      if (!livre.current && passar(e.shiftKey)) e.preventDefault();
      livre.current = false;
      return;
    }
    livre.current = key === "Escape" || (livre.current && key === "Shift");
    const alvo = ({
      ArrowDown: [ctrl ? ultimaL : de.r + 1, de.c], ArrowUp: [ctrl ? 0 : de.r - 1, de.c], ArrowRight: [de.r, ctrl ? ultimaC : de.c + 1], ArrowLeft: [de.r, ctrl ? 0 : de.c - 1],
      Home: [ctrl ? 0 : de.r, 0], End: [ctrl ? ultimaL : de.r, ultimaC], PageDown: [de.r + pagina, de.c], PageUp: [de.r - pagina, de.c],
    } as Record<string, [number, number]>)[key];
    const letra = ctrl ? key.toLowerCase() : "", coluna = columns[sel.c]!;
    if (alvo) ir(...alvo, e.shiftKey);
    else if (key === "Escape") { if (tamanho(marcada) > 1) ir(sel.r, sel.c); return; }
    else if (letra === "a") { setSel({ id: ids[0], r: 0, c: 0, pr: ultimaL, pc: ultimaC }); focar.current = true; }
    else if (letra === "z") desfazer(e.shiftKey ? "redo" : "undo");
    else if (letra === "y") desfazer("redo");
    // Com uma célula só, Ctrl+R continua recarregando a página.
    else if (letra === "d" && (sel.r || sel.pr)) { const a = marcada, um = a.r0 === a.r1 ? 1 : 0; preencher({ ...a, r0: a.r0 - um, r1: a.r0 - um }, { ...a, r0: a.r0 - um + 1 }); }
    else if (letra === "r" && marcada.c1 > marcada.c0) preencher({ ...marcada, c1: marcada.c0 }, { ...marcada, c0: marcada.c0 + 1 });
    else if (ctrl) return;
    else if (key === "Enter" || key === "F2") editar();
    else if (key === "Delete" || key === "Backspace") mudar(marcada, (r, c) => validar(columns[c]!, columns[c]!.parse ? columns[c]!.parse!("", linhas[r]!) ?? null : valorVazio(columns[c]!.type), linhas[r]!), "clear");
    else if (key === " " && coluna.type === "checkbox" && !coluna.editor) editar();
    // Acento e teclado do Android chegam sem a letra: ela cai no campo, já aberto.
    else if (key.length === 1 || key === "Dead" || key === "Process" || key === "Unidentified") { editar(key); if (!coluna.editor) return; }
    else return;
    e.preventDefault();
  };

  const levar = (e: ClipboardEvent, cortar = false) => {
    if (edicao || !e.clipboardData || celula.current !== document.activeElement) return;
    e.preventDefault();
    const { r0, r1, c0, c1 } = marcada, m: string[][] = [];
    for (let r = r0; r <= r1; r++) m.push(columns.slice(c0, c1 + 1).map((col, k) => { const v = conteudo(r, c0 + k); return "texto" in v ? semFormula(v.texto) : paraPlanilha(col, v.value, linhas[r]!); }));
    e.clipboardData.setData("text/plain", paraTsv(m));
    if (cortar) mudar(marcada, (r, c) => validar(columns[c]!, valorVazio(columns[c]!.type), linhas[r]!), "clear");
    setAviso(t.copied(tamanho(marcada)));
  };
  const colar = (e: ClipboardEvent) => {
    if (edicao || !e.clipboardData || celula.current !== document.activeElement || !onChange) return;
    e.preventDefault();
    const texto = e.clipboardData.getData("text/plain");
    if (!texto) return;
    const m = deTsv(texto), altura = m.length, largo = Math.max(...m.map(l => l.length)), a = marcada, h = a.r1 - a.r0 + 1, w = a.c1 - a.c0 + 1;
    // Se cabe um número exato de vezes na seleção, repete até enchê-la.
    const linhasM = h % altura || w % largo ? altura : h, colunasM = h % altura || w % largo ? largo : w;
    const alvo = { r0: a.r0, c0: a.c0, r1: Math.min(ultimaL, a.r0 + linhasM - 1), c1: Math.min(ultimaC, a.c0 + colunasM - 1) };
    mudar(alvo, (r, c) => interpretar(columns[c]!, comFormula(m[(r - a.r0) % altura]![(c - a.c0) % largo] ?? ""), linhas[r]!), "paste", linhasM * colunasM - tamanho(alvo));
    setSel({ id: ids[a.r0], r: a.r0, c: a.c0, pr: alvo.r1, pc: alvo.c1 });
    focar.current = true;
  };

  // No document: sem texto marcado na página, o navegador manda o evento ao <body>, e não à célula em foco.
  const transferir = useEvento((e: ClipboardEvent) => { if (e.type === "paste") colar(e); else levar(e, e.type === "cut" && Boolean(onChange)); });
  useEffect(() => {
    if (!focada) return;
    const tipos = ["copy", "cut", "paste"] as const;
    for (const tipo of tipos) document.addEventListener(tipo, transferir);
    return () => { for (const tipo of tipos) document.removeEventListener(tipo, transferir); };
  }, [focada, transferir]);

  const celulaEm = (x: number, y: number) => {
    const el = rolo.current!, q = el.getBoundingClientRect(), dx = x - q.left, px = fixa && dx < larguras[0]! ? dx : dx + el.scrollLeft;
    return { r: entre(Math.floor((y - q.top + el.scrollTop) / linha) - 1, 0, ultimaL), c: Math.max(0, inicios.findLastIndex(i => i <= px)) };
  };
  /** Segue o ponteiro até soltar, rolando quando ele passa da borda. */
  const arrastar = (e: PointerEvent, mover: (r: number, c: number) => void, soltar?: () => void) => {
    let { clientX: x, clientY: y } = e, quadro = 0, antes = "";
    const folga = e.pointerType === "touch" ? 28 : 0, inicio = [x, y];
    const passo = () => {
      const el = rolo.current;
      if (!el) return;
      const q = el.getBoundingClientRect(), dx = Number(x > q.right - folga) - Number(x < q.left + folga), dy = Number(y > q.bottom - folga) - Number(y < q.top + linha);
      if (dx || dy) el.scrollBy(dx * 14, dy * 14);
      const { r, c } = celulaEm(entre(x, q.left + 1, q.right - 1), entre(y, q.top + linha + 1, q.bottom - 1)), chave = `${r},${c}`;
      if (chave !== antes) { antes = chave; mover(r, c); }
      quadro = requestAnimationFrame(passo);
    };
    const seguirPonteiro = (ev: globalThis.PointerEvent) => {
      x = ev.clientX; y = ev.clientY;
      if (!quadro && Math.hypot(x - inicio[0]!, y - inicio[1]!) > 3) passo();
    };
    const fim = () => {
      cancelAnimationFrame(quadro);
      removeEventListener("pointermove", seguirPonteiro);
      removeEventListener("pointerup", fim);
      removeEventListener("pointercancel", fim);
      if (quadro) soltar?.();
    };
    addEventListener("pointermove", seguirPonteiro);
    addEventListener("pointerup", fim);
    addEventListener("pointercancel", fim);
  };
  const ondeFoi = (e: MouseEvent) => {
    const alvo = (e.target as Element).closest<HTMLElement>("[data-c]");
    return alvo && rolo.current!.contains(alvo) ? { r: Number(alvo.parentElement!.dataset.index), c: Number(alvo.dataset.c), caixa: Boolean((e.target as Element).closest("[data-caixa]")) } : null;
  };
  /** Tirar o foco do campo grava o que foi digitado. */
  const fechar = () => { if (edicao) (document.activeElement as HTMLElement | null)?.blur(); };
  const interativo = (e: MouseEvent) => (e.target as Element).closest("input, textarea, select, a, button, [role=separator], [data-editor]");
  const porToque = useRef(false), tinhaFoco = useRef(false), preenchimento = useRef<Area | null>(null);
  const apertar = (e: PointerEvent<HTMLDivElement>) => {
    porToque.current = e.pointerType === "touch";
    tinhaFoco.current = celula.current === document.activeElement;
    const alvo = ondeFoi(e);
    if (!alvo || e.button || interativo(e)) return;
    if ((e.target as Element).closest("[data-alca]")) {
      const de = marcada;
      return arrastar(e, (r, c) => {
        // Um eixo só: o que andou mais.
        const v = r > de.r1 ? r - de.r1 : Math.min(0, r - de.r0), h = c > de.c1 ? c - de.c1 : Math.min(0, c - de.c0);
        preenchimento.current = !v && !h ? null : Math.abs(v) >= Math.abs(h) ? { ...de, ...(v > 0 ? { r0: de.r1 + 1, r1: r } : { r0: r, r1: de.r0 - 1 }) } : { ...de, ...(h > 0 ? { c0: de.c1 + 1, c1: c } : { c0: c, c1: de.c0 - 1 }) };
        setPrevia(preenchimento.current);
      }, () => {
        const para = preenchimento.current;
        setPrevia(null);
        if (!para) return;
        preencher(de, para);
        setSel({ id: ids[Math.min(de.r0, para.r0)], r: Math.min(de.r0, para.r0), c: Math.min(de.c0, para.c0), pr: Math.max(de.r1, para.r1), pc: Math.max(de.c1, para.c1) });
        focar.current = true;
      });
    }
    // No toque, arrastar é rolar: a seleção fica para o clique.
    if (porToque.current) return;
    fechar();
    ir(alvo.r, alvo.c, e.shiftKey);
    arrastar(e, (r, c) => { setSel(s => (e.shiftKey ? { ...s, pr: r, pc: c } : { id: ids[alvo.r], r: alvo.r, c: alvo.c, pr: r, pc: c })); });
  };
  const clicar = (e: MouseEvent) => {
    const alvo = ondeFoi(e);
    if (!alvo || interativo(e) || (edicao && ids[alvo.r] === edicao.id && columns[alvo.c]!.key === edicao.key)) return;
    if (!porToque.current) { if (alvo.caixa && !e.shiftKey && !presa(columns[alvo.c]!, linhas[alvo.r]!)) alternar(alvo.r, alvo.c); }
    else if (alvo.r === sel.r && alvo.c === sel.c && tinhaFoco.current) editar();
    else { fechar(); ir(alvo.r, alvo.c); }
  };

  const mudarLargura = (c: number, valor: number | undefined, avisar = true) => {
    const { key, minWidth = 64 } = columns[c]!, { [key]: _, ...resto } = ajustes, novos = valor === undefined ? resto : { ...resto, [key]: entre(Math.round(valor), minWidth, 960) };
    setAjustes(novos);
    if (avisar) onColumnWidthsChange?.(novos);
  };
  const esticar = (e: PointerEvent, c: number) => {
    if (e.button) return;
    e.preventDefault();
    const inicio = e.clientX, antes = larguras[c]!;
    const mover = (ev: globalThis.PointerEvent) => mudarLargura(c, antes + ev.clientX - inicio, false);
    const fim = (ev: globalThis.PointerEvent) => {
      removeEventListener("pointermove", mover);
      removeEventListener("pointerup", fim);
      removeEventListener("pointercancel", fim);
      if (ev.clientX !== inicio) mudarLargura(c, antes + ev.clientX - inicio);
    };
    addEventListener("pointermove", mover);
    addEventListener("pointerup", fim);
    addEventListener("pointercancel", fim);
  };

  // A linha nova pode chegar depois da resposta, ou antes dela.
  const [nova, setNova] = useState<{ id?: string; antes: number } | null>(null);
  const criar = async () => {
    const antes = ids.length;
    try { setNova({ antes, id: (await onAddRow!()) || undefined }); } catch (erro) { setAviso(t.saveError(erro)); }
  };
  const chegar = useEvento(() => {
    if (!nova) return;
    const r = nova.id === undefined ? (ids.length > nova.antes ? ultimaL : undefined) : posicao.get(nova.id);
    if (r === undefined) return;
    setNova(null);
    ir(r, Math.max(0, columns.findIndex(c => !presa(c, linhas[r]!))));
  });
  useEffect(chegar, [nova, ids, chegar]);

  // O rodapé conta o que falta resolver.
  const conta = useMemo(() => {
    const c = { saving: 0, error: 0, invalid: 0 };
    for (const linha of notas.values()) for (const nota of Object.values(linha)) c[nota.status]++;
    return c;
  }, [notas]);
  const problemas = conta.error + conta.invalid;
  const [salvou, setSalvou] = useState({ antes: 0, feito: false });
  if (salvou.antes !== conta.saving) setSalvou({ antes: conta.saving, feito: !conta.saving && !conta.error });
  const listar = (situacoes: Nota<T>["status"][]) => [...notas].flatMap(([id, linha]) => Object.entries(linha).flatMap(([key, nota]) => (situacoes.includes(nota.status) ? [{ id, key, nota }] : [])));
  const repetir = () => { aplicar(listar(["error"]).map(({ id, key, nota }) => ({ id, key, row: nota.row, novo: { value: nota.value } })), "retry", false); focar.current = true; };
  const descartar = () => {
    aplicar(listar(["error", "invalid"]).map(({ id, key, nota }) => { const col = colunaDe(key); return { id, key, row: nota.row, novo: { value: col && valorDe(col, linhas[posicao.get(id) ?? -1] ?? nota.row) } }; }), "discard");
    focar.current = true;
  };
  const proxima = () => {
    const lugares = listar(["error", "invalid"]).flatMap(({ id, key }) => { const r = posicao.get(id); return r === undefined ? [] : [{ r, c: columns.findIndex(c => c.key === key) }]; }).sort((a, b) => a.r - b.r || a.c - b.c);
    const alvo = lugares.find(p => p.r > sel.r || (p.r === sel.r && p.c > sel.c)) ?? lugares[0];
    if (alvo) ir(alvo.r, alvo.c);
  };

  const notaAtiva = pronto && ids.length ? notaDe(sel.r, sel.c) : undefined, recado = edicao ? edicao.erro : focada ? notaAtiva?.message : undefined;
  const falhouCarga = Boolean(refreshError);
  const texto = !pronto ? (status === "loading" ? t.loading : status === "empty" && !emptyMessage ? t.empty : "")
    : [falhouCarga && t.refreshError, conta.error > 0 && t.failed(conta.error), conta.invalid > 0 && t.invalid(conta.invalid)].filter(Boolean).join(" · ")
      || (conta.saving ? t.saving(conta.saving) : aviso || (tamanho(marcada) > 1 ? t.selected(tamanho(marcada)) : salvou.feito ? t.saved : ""));
  const marca = falhouCarga || problemas ? "error" : conta.saving ? "running" : texto === t.saved ? "success" : null;
  const alca = pronto && usada && onChange && !edicao ? `${marcada.r1},${marcada.c1}` : "";
  const botaoNova = onAddRow ? <button type="button" className={styles.botao} onClick={criar}><Plus size={16} {...traco} />{t.addRow}</button> : null;

  return (
    <div
      {...props} ref={raiz} tabIndex={-1} data-appearance={appearance} data-status={status} data-density={density} className={juntar(painel.painel, styles.raiz, className)}
      onFocus={e => { props.onFocus?.(e); setFocada(rolo.current?.contains(e.target) ?? false); if (!usada && e.target === celula.current) setSel({ ...sel, id: ids[sel.r] }); }} onBlur={e => { props.onBlur?.(e); if (!e.currentTarget.contains(e.relatedTarget)) { setFocada(false); livre.current = false; } }}
    >
      {pronto ? (
        <div
          ref={rolo} role="grid" aria-label={label} aria-describedby={instrucoes} aria-rowcount={ids.length + 1} aria-colcount={columns.length} aria-multiselectable="true" aria-readonly={!onChange || undefined} aria-busy={loading || undefined}
          className={juntar(styles.rolo, cn.scroller)} style={{ maxHeight, "--_linha": `${linha}px`, "--_total": `${total}px` } as CSSProperties}
          onKeyDown={teclar} onPointerDown={apertar} onClick={clicar}
          // O foco é da célula ativa, e não da que recebeu o clique: com Shift ou arrastando, são duas.
          onMouseDown={e => { if (ondeFoi(e) && !interativo(e)) e.preventDefault(); }}
          onDoubleClick={e => { const alvo = ondeFoi(e); if (alvo && !edicao && !interativo(e) && !porToque.current && columns[alvo.c]!.type !== "checkbox") editar(); }}
        >
          <div ref={regua} className={styles.regua} aria-hidden="true" />
          <div role="row" aria-rowindex={1} className={juntar(styles.linha, styles.cabecalho, cn.header)}>
            {visiveis.map(c => {
              const col = columns[c]!;
              return (
                <div key={col.key} role="columnheader" aria-colindex={c + 1} data-align={alinhada(col as DataGridColumn<never>)} data-fixa={(fixa && !c) || undefined} data-ativa={(usada && c >= marcada.c0 && c <= marcada.c1) || undefined}
                  className={juntar(styles.celula, cn.headerCell)} style={fixa && !c ? { width: larguras[0] } : { width: larguras[c], insetInlineStart: inicios[c] }}>
                  <span className={styles.texto} title={col.header}>{col.header}</span>
                  <div role="separator" aria-orientation="vertical" aria-label={t.resize(col.header)} aria-valuenow={larguras[c]} aria-valuemin={col.minWidth ?? 64} aria-valuemax={960} tabIndex={c === sel.c ? 0 : -1} className={styles.divisa}
                    onPointerDown={e => esticar(e, c)} onDoubleClick={() => mudarLargura(c, undefined)}
                    onKeyDown={e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); mudarLargura(c, larguras[c]! + d * (e.shiftKey ? 48 : 8)); } }} />
                </div>
              );
            })}
          </div>
          <div role="rowgroup" className={styles.corpo} style={{ height: ids.length * linha }}>
            {virtualL.getVirtualItems().map(({ index: r }) => (
              <Linha
                key={ids[r]} r={r} row={linhas[r]!} topo={r * linha} columns={columns as DataGridColumn<unknown>[]} visiveis={visiveis} larguras={larguras} inicios={inicios} fixa={fixa} editavel={Boolean(onChange)}
                ativa={r === sel.r ? sel.c : -1} faixa={usada ? faixa(marcada, r) : ""} previa={faixa(previa, r)} alca={alca.startsWith(`${r},`) ? marcada.c1 : -1} notas={notas.get(ids[r]!) as LinhaProps["notas"]} quieto={conta.saving > 20}
                edicao={edicao?.id === ids[r] ? edicao : null} t={t} cn={cn} celula={celula} balao={recado && r === sel.r ? balao : undefined} aoGravar={gravar} aoDigitar={limparErro} aoSair={sair}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className={juntar(styles.estado, cn.state)} style={{ minHeight: Math.min(maxHeight, 280) }}>
          {status === "loading" ? <p aria-hidden="true"><MarcaSituacao status="running" />{t.loading}</p> : status === "error" ? <p role="alert">{t.loadError}</p> : emptyMessage ?? <p aria-hidden="true">{t.empty}</p>}
          {status === "error" && onRetry ? <button type="button" className={styles.botao} onClick={onRetry}>{t.retry}</button> : status === "empty" ? botaoNova : null}
        </div>
      )}
      <span id={instrucoes} hidden>{t.instructions}</span>
      <div className={pronto ? juntar(styles.rodape, cn.footer) : leitor.srOnly}>
        {pronto ? botaoNova : null}
        {pronto && marca ? <MarcaSituacao status={marca} size={16} /> : null}
        <span role="status" className={styles.recado}>{texto}</span>
        {pronto && !texto ? <span className={styles.recado}>{t.rows(ids.length)}</span> : null}
        {pronto && (falhouCarga ? onRetry : conta.error > 0) ? <button type="button" className={styles.botao} onClick={falhouCarga ? onRetry : repetir}>{t.retry}</button> : null}
        {pronto && problemas ? <><button type="button" className={styles.botao} onClick={proxima}>{t.next}</button><button type="button" className={styles.botao} onClick={descartar}>{t.discard}</button></> : null}
        {pronto && actions ? <div className={styles.acoes}>{actions}</div> : null}
      </div>
      {recado ? <Balao key={`${sel.r},${sel.c}`} id={balao} ancora={celula} className={cn.message}>{recado}</Balao> : null}
    </div>
  );
}
const vazias: never[] = [];

/** A mensagem junto da célula, fora da área que rola para não ser cortada. */
function Balao({ id, ancora, className, children }: { id: string; ancora: RefObject<HTMLDivElement | null>; className?: string; children: string }) {
  const camada = useCamada(), vidro = useVidro(), nada = (e: Event) => e.preventDefault();
  return (
    <Popover.Root open>
      <Popover.Anchor virtualRef={ancora as RefObject<HTMLDivElement>} />
      <Popover.Portal container={camada}>
        <Popover.Content id={id} role="presentation" {...vidro.atributos} className={juntar(vidro.classe, camadaCss.flutua, styles.balao, className)} align="start" sideOffset={6} collisionPadding={8} hideWhenDetached onOpenAutoFocus={nada} onCloseAutoFocus={nada}>{children}</Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface LinhaProps {
  r: number; row: unknown; topo: number; columns: DataGridColumn<unknown>[]; visiveis: number[]; larguras: number[]; inicios: number[]; fixa: boolean; editavel: boolean;
  ativa: number; faixa: string; previa: string; alca: number; notas?: Readonly<Record<string, Nota<never>>>; quieto: boolean; edicao: Edicao | null;
  t: DataGridLabels; cn: Partial<Record<DataGridPart, string>>; celula: RefObject<HTMLDivElement | null>; balao?: string;
  aoGravar: (entrada: Entrada | null, rumo?: Rumo) => void; aoDigitar: () => void; aoSair: () => void;
}
const Linha = memo(function Linha({ r, row, topo, columns, visiveis, larguras, inicios, fixa, editavel, ativa, faixa, previa, alca, notas, quieto, edicao, t, cn, celula, balao, aoGravar, aoDigitar, aoSair }: LinhaProps) {
  return (
    <div role="row" aria-rowindex={r + 2} data-index={r} data-frente={ativa >= 0 || alca >= 0 || undefined} className={juntar(styles.linha, cn.row)} style={{ transform: `translateY(${topo}px)` }}>
      {visiveis.map(c => {
        const col = columns[c]!, nota = notas?.[col.key], agora = conteudoDe(nota, valorDe(col, row)), editando = edicao?.key === col.key ? edicao : null, dentro = lados(faixa, c), foco = c === ativa;
        const value = "texto" in agora ? agora.texto : agora.value, text = "texto" in agora ? agora.texto : mostrar(col, agora.value, row), problema = nota && nota.status !== "saving";
        const travada = !editavel || (typeof col.readOnly === "function" ? col.readOnly(row) : Boolean(col.readOnly));
        return (
          <div
            key={col.key} ref={foco ? celula : undefined} role="gridcell" aria-colindex={c + 1} tabIndex={foco && !editando ? 0 : -1} aria-selected={Boolean(dentro)} aria-readonly={travada || undefined}
            aria-invalid={problema || undefined} aria-describedby={foco && balao && !editando ? balao : undefined} data-c={c} data-sel={dentro} data-previa={lados(previa, c)} data-ativa={(foco && dentro !== undefined) || undefined} data-editando={editando ? "" : undefined}
            data-nota={nota?.status} data-align={alinhada(col as DataGridColumn<never>)} data-fixa={(fixa && !c) || undefined} data-trava={(editavel && travada) || undefined} data-tipo={col.type}
            className={juntar(styles.celula, cn.cell)} style={fixa && !c ? { width: larguras[0] } : { width: larguras[c], insetInlineStart: inicios[c] }}
          >
            {editando && col.editor && !editando.trava ? (
              <Proprio>{col.editor({ value, row, text, label: col.header, initialText: editando.tecla, commit: v => aoGravar({ value: v }, "fica"), cancel: aoSair })}</Proprio>
            ) : editando ? (
              <Editor type={col.type} options={col.options} texto={editando.texto} valor={value} trava={editando.trava} label={col.header} dica={col.type === "date" ? t.datePlaceholder : undefined}
                erro={editando.erro} descricao={balao} className={cn.editor} classeOpcoes={cn.options} aoGravar={aoGravar} aoDigitar={aoDigitar} />
            ) : (
              <>
                {col.render && !("texto" in agora) ? <span className={styles.texto}>{col.render({ value, row, text })}</span>
                  : col.type === "checkbox" && !("texto" in agora) ? <><span className={styles.caixa} data-caixa="" data-marcada={value ? "" : undefined} aria-hidden="true" /><span className={leitor.srOnly}>{value ? t.yes : t.no}</span></>
                    : <span className={styles.texto}>{text}</span>}
                {problema || (nota && !quieto) ? <MarcaSituacao status={nota.status === "saving" ? "running" : nota.status === "error" ? "error" : "denied"} size={14} className={styles.marca} /> : null}
                {c === alca ? <span className={styles.alca} data-alca="" aria-hidden="true" /> : null}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
});

/** O editor de quem usa: recebe o foco ao abrir. */
function Proprio({ children }: { children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    const el = caixa.current!;
    if (!el.contains(document.activeElement)) el.querySelector<HTMLElement>("input, textarea, select, button, [tabindex]")?.focus({ preventScroll: true });
  }, []);
  return <div ref={caixa} className={styles.proprio} data-editor="">{children}</div>;
}

/** A tabela editável, no estilo de planilha. */
export const DataGrid = forwardRef(Grade) as unknown as (<T>(props: DataGridProps<T> & RefAttributes<HTMLDivElement>) => ReactElement) & { displayName?: string };
DataGrid.displayName = "DataGrid";
