"use client";

import { forwardRef, memo, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { numero } from "../../graficos/escala";
import { Moldura, type ChartBaseProps, type ChartLabels, type ChartPart } from "../../graficos/Moldura";
import { juntar } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./status-grid.module.css";
import { alocar } from "./vagas";

export type StatusGridTone = "neutral" | "muted" | "accent" | "success" | "warning" | "danger" | "info";
export interface StatusGridStatus {
  id: string;
  label: string;
  /** O estado comum fica neutro, para o que pede ação sobressair. */
  tone?: StatusGridTone;
  /** Qualquer cor CSS, no lugar da do tom. */
  color?: string;
  /** Cheio ou vazado, para não depender só da cor. Sem isto, só `danger` é vazado. */
  mark?: "solid" | "outline";
}
export interface StatusGridItem {
  id: string;
  label: string;
  /** O `id` de uma das situações. */
  status: string;
}
export type StatusGridPart = Exclude<ChartPart, "legend"> | "status" | "cell";
export interface StatusGridLabels extends ChartLabels {
  /** Nome do grupo de botões que conta e filtra. */
  filter: string;
  item: string; status: string; detail: string;
  /** A leitura com um filtro ligado: "Falhou, de 747 conversas". */
  filtered: (status: string, total: string) => string;
}
export interface StatusGridProps extends Omit<ChartBaseProps, "labels" | "classNames" | "colors" | "onSelect"> {
  items: StatusGridItem[];
  /** Na ordem da legenda. */
  statuses: StatusGridStatus[];
  /** O que se conta: `{ one: "conversa", other: "conversas" }`. */
  unit?: { one: string; other: string };
  /** O que dizer do item além da situação, como "há 4 min". Só é chamada para o item lido e na tabela. */
  describe?: (item: StatusGridItem) => string;
  /** Só esta situação fica acesa. */
  filter?: string | null;
  defaultFilter?: string | null;
  onFilterChange?: (status: string | null) => void;
  /** O item marcado. Parado, a leitura é a dele. */
  selected?: string | null;
  /** Clique ou Enter. No toque, o primeiro lê e o segundo abre. */
  onItemSelect?: (item: StatusGridItem) => void;
  labels?: Partial<StatusGridLabels>;
  classNames?: Partial<Record<StatusGridPart, string>>;
}

const cores: Record<StatusGridTone, string> = {
  neutral: "color-mix(in oklab, var(--g-control-border) 60%, var(--g-surface))", muted: "color-mix(in oklab, var(--g-control-border) 26%, var(--g-surface))", accent: "var(--g-accent)",
  success: "var(--g-success)", warning: "var(--g-warning)", danger: "var(--g-danger)", info: "var(--g-info)",
};
const padrao = {
  empty: "Nada em andamento", filter: "Filtrar por situação", item: "Item", status: "Situação", detail: "Detalhe",
  filtered: (status: string, total: string) => `${status}, de ${total}`,
};
const inteiro = numero();
const corDe = (s: StatusGridStatus) => s.color ?? cores[s.tone ?? "neutral"];
const marcaDe = (s?: StatusGridStatus) => s?.mark ?? (s?.tone === "danger" ? "outline" : "solid");

const BLOCO = 48;
/** Um pedaço do desenho. `situacoes` é texto, para o memo comparar pelo valor: uma mudança refaz só o bloco dela. */
const Bloco = memo(function Bloco({ de, situacoes, marcas, classe }: { de: number; situacoes: string; marcas: string; classe?: string }) {
  const marca = marcas.split(",");
  return situacoes.split(",").map((s, k) => s
    ? <i key={k} data-i={de + k} data-marca={marca[Number(s)]} className={juntar(styles.celula, classe)} style={{ "--_c": `var(--_s${s})` } as CSSProperties} />
    : <i key={k} data-i={de + k} data-vaga="" className={juntar(styles.celula, classe)} />);
});

/** Um quadrado por item, com a cor da situação: centenas de uma vez, e o que pede ação salta aos olhos. */
export const StatusGrid = forwardRef<HTMLElement, StatusGridProps>(function StatusGrid({
  items, statuses, unit = { one: "item", other: "itens" }, describe, filter, defaultFilter = null, onFilterChange, selected = null, onItemSelect,
  labels, classNames: c = {}, status, height = 120, className, onKeyDown, tableToggle = true, ...props
}, ref) {
  const t = { ...padrao, ...labels }, grade = useRef<HTMLDivElement>(null), relido = useRef(false), porToque = useRef(false);
  const [interno, setInterno] = useState(defaultFilter), filtro = filter === undefined ? interno : filter;
  const [apontado, setApontado] = useState<string | null>(null), [anuncio, setAnuncio] = useState("");
  const [lugar, setLugar] = useState(() => ({ items, vagas: alocar([], items.map(i => i.id)) }));
  if (lugar.items !== items) setLugar({ items, vagas: alocar(lugar.vagas, items.map(i => i.id)) });
  const { vagas } = lugar;

  const porId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);
  const indice = useMemo(() => new Map(statuses.map((s, k) => [s.id, k])), [statuses]);
  const contas = useMemo(() => { const n = new Map<string, number>(); for (const i of porId.values()) n.set(i.status, (n.get(i.status) ?? 0) + 1); return n; }, [porId]);
  const nome = (s: string) => statuses[indice.get(s) ?? -1]?.label ?? s;
  const conta = (n: number) => `${inteiro(n)} ${n === 1 ? unit.one : unit.other}`;
  const frase = (i: StatusGridItem) => [nome(i.status), describe?.(i)].filter(Boolean).join(", ");

  const ativo = apontado === null ? undefined : porId.get(apontado), lido = ativo ?? (selected === null ? undefined : porId.get(selected));
  const [valor, detalhe] = lido ? [lido.label, frase(lido)]
    : filtro !== null ? [inteiro(contas.get(filtro) ?? 0), t.filtered(nome(filtro), conta(porId.size))]
    : [inteiro(porId.size), porId.size === 1 ? unit.one : unit.other];

  const apontar = (id: string | null) => { setAnuncio(""); setApontado(id); };
  const itemEm = (alvo: EventTarget) => porId.get(vagas[Number((alvo as Element).closest<HTMLElement>("[data-i]")?.dataset.i ?? -1)] ?? "");
  const escolher = useEvento((item: StatusGridItem) => onItemSelect?.(item));
  const filtrar = (s: string) => { const novo = filtro === s ? null : s; apontar(null); setInterno(novo); onFilterChange?.(novo); };

  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    const alvo = e.target as Element, el = grade.current;
    // A tecla em um botão, da legenda ou da tabela, é dele.
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !el || alvo.closest("button, a, input") || !alvo.contains(el)) return;
    const aqui = apontado === null ? -1 : vagas.indexOf(apontado), fim = vagas.length;
    const serve = (k: number) => { const item = porId.get(vagas[k] ?? ""); return item && (filtro === null || item.status === filtro); };
    const andar = (de: number, passo: number) => { for (let k = de + passo; k >= 0 && k < fim; k += passo) if (serve(k)) return k; return aqui; };
    const linha = () => getComputedStyle(el).gridTemplateColumns.split(" ").length;
    const ir = ({
      ArrowRight: () => andar(aqui, 1), ArrowLeft: () => andar(aqui < 0 ? fim : aqui, -1),
      ArrowDown: () => (aqui < 0 ? andar(-1, 1) : andar(aqui, linha())), ArrowUp: () => (aqui < 0 ? andar(fim, -1) : andar(aqui, -linha())),
      Home: () => andar(-1, 1), End: () => andar(fim, -1),
    } as Record<string, () => number>)[e.key]?.();
    if (ir !== undefined) {
      e.preventDefault();
      const item = porId.get(vagas[ir] ?? "");
      if (!item) return;
      setApontado(item.id);
      setAnuncio(`${item.label}, ${frase(item)}`);
      el.querySelector(`[data-i="${ir}"]`)?.scrollIntoView?.({ block: "nearest" });
    } else if (e.key === "Escape" && ativo) { e.stopPropagation(); apontar(null); }
    else if ((e.key === "Enter" || e.key === " ") && ativo && onItemSelect) { e.preventDefault(); escolher(ativo); }
  };

  const aoPassar = (e: PointerEvent) => { if (e.pointerType === "touch") return; const item = itemEm(e.target); if (item && item.id !== apontado) apontar(item.id); };
  // Os quadrados são menores que o dedo: o primeiro toque só lê, e abrir pede o segundo no mesmo.
  const aoEncostar = (e: PointerEvent) => { porToque.current = e.pointerType === "touch"; relido.current = porToque.current && itemEm(e.target)?.id === apontado; };
  const aoClicar = (e: MouseEvent) => {
    const item = itemEm(e.target);
    if (!item) return;
    if (porToque.current && !relido.current) apontar(item.id); else escolher(item);
    porToque.current = false;
  };

  // Direto no elemento: mover a marca não refaz bloco nenhum.
  const lidoEm = lido ? vagas.indexOf(lido.id) : -1;
  useIsoLayoutEffect(() => {
    const el = grade.current?.querySelector(`[data-i="${lidoEm}"]`);
    el?.setAttribute("data-lida", "");
    return () => el?.removeAttribute("data-lida");
  });

  const marcas = statuses.map(marcaDe).join(","), blocos: ReactNode[] = [];
  for (let de = 0; de < vagas.length; de += BLOCO) {
    const situacoes = vagas.slice(de, de + BLOCO).map(id => { const item = porId.get(id ?? ""); return item ? indice.get(item.status) ?? statuses.length : ""; }).join(",");
    blocos.push(<Bloco key={de} de={de} situacoes={situacoes} marcas={marcas} classe={c.cell} />);
  }
  const tons = Object.fromEntries([...statuses, { id: "", label: "" }].map((s, k) => [`--_s${k}`, filtro === null || filtro === s.id ? corDe(s) : `color-mix(in oklab, ${corDe(s)} 20%, var(--_fundo))`]));

  const clicavel = Boolean(onItemSelect), tabela = {
    colunas: [t.item, t.status, ...(describe ? [t.detail] : [])],
    // A Moldura só lê as linhas quando mostra a tabela.
    get linhas() {
      return vagas.map(id => porId.get(id ?? "")).filter(i => i !== undefined).filter(i => filtro === null || i.status === filtro)
        .map(i => [clicavel ? <button key="nome" type="button" className={styles.abrir} onClick={() => escolher(i)}>{i.label}</button> : i.label, nome(i.status), ...(describe ? [describe(i)] : [])]);
    },
  };

  return (
    <Moldura ref={ref} {...props} height={height} status={status ?? (items.length ? "ready" : "empty")} labels={{ empty: t.empty, ...labels }} tableToggle={tableToggle} className={juntar(styles.raiz, className)} onKeyDown={teclar}
      classNames={c} valor={valor} detalhe={detalhe} tabela={tabela} total={0} ativo={null} aoMudar={() => { if (apontado !== null) apontar(null); }}>
      {() => (
        <>
          <div role="group" aria-label={t.filter} className={styles.situacoes}>
            {statuses.map(s => (
              <button key={s.id} type="button" aria-pressed={filtro === s.id} className={juntar(styles.situacao, c.status)} onClick={() => filtrar(s.id)}>
                <i data-marca={marcaDe(s)} className={styles.celula} style={{ "--_c": corDe(s) } as CSSProperties} />{s.label} <b>{inteiro(contas.get(s.id) ?? 0)}</b>
              </button>
            ))}
          </div>
          <div ref={grade} className={styles.grade} data-clicavel={clicavel || undefined} style={tons as CSSProperties} onPointerOver={aoPassar} onPointerDown={aoEncostar} onClick={aoClicar}>{blocos}</div>
          <span className={leitor.srOnly} aria-live="polite">{anuncio}</span>
        </>
      )}
    </Moldura>
  );
});
