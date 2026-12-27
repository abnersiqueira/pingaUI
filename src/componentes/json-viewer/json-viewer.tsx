"use client";

import { Check, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, ChevronUp, Copy, Link2, Search, X } from "lucide-react";
import { forwardRef, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Realce } from "../../pecas/Realce";
import leitor from "../../pecas/so-leitor.module.css";
import { copiar } from "../copy-button/copiar";
import { ateONivel, buscar, contar, copiavel, linhas as linhasDe, raizDe, texto, todos, type JsonValueType, type No } from "./json";
import styles from "./json-viewer.module.css";

export type { JsonValueType };
export interface JsonViewerCopyDetail { kind: "value" | "path"; path: string; text: string }
export interface JsonViewerProps {
  data: unknown;
  rootName?: string;
  /** Quantos níveis já começam abertos. */
  defaultExpandDepth?: number;
  /** Os caminhos abertos, como `root.canais[0]`. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (paths: string[]) => void;
  searchable?: boolean;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Quantos itens de cada grupo aparecem por vez. */
  pageSize?: number;
  copyable?: boolean;
  onCopy?: (detail: JsonViewerCopyDetail) => void;
  onSelect?: (detail: { path: string; value: unknown; type: JsonValueType }) => void;
  /** O rodapé com o caminho da linha escolhida. */
  showPath?: boolean;
  maxHeight?: number | string;
  label?: string;
  className?: string;
}

/** Um texto enorme trava a linha; a cópia leva o texto inteiro. */
const curto = (t: string) => (t.length > 400 ? `${t.slice(0, 400)}…` : t);

export const JsonViewer = forwardRef<HTMLDivElement, JsonViewerProps>(function JsonViewer({ data, rootName = "root", defaultExpandDepth = 1, expanded, defaultExpanded, onExpandedChange, searchable = true, query, defaultQuery = "", onQueryChange, pageSize = 50, copyable = true, onCopy, onSelect, showPath = true, maxHeight = 420, label = "JSON", className }, ref) {
  const id = useId(), arvore = useRef<HTMLDivElement>(null), raiz = useMemo(() => raizDe(data, rootName), [data, rootName]);
  const [abertos, mudarAbertos] = useValor(expanded, () => defaultExpanded ?? ateONivel(raiz, defaultExpandDepth), onExpandedChange), [busca, mudarBusca] = useValor(query, defaultQuery, onQueryChange);
  const [limites, setLimites] = useState<Record<string, number>>({}), [atual, setAtual] = useState(rootName), [vez, setVez] = useState(0), [copiado, setCopiado] = useState(""), [aviso, setAviso] = useState("");
  const conjunto = useMemo(() => new Set(abertos), [abertos]), visiveis = useMemo(() => linhasDe(raiz, conjunto, path => limites[path] ?? Math.max(1, pageSize)), [raiz, conjunto, limites, pageSize]);
  const achados = useMemo(() => buscar(raiz, searchable ? busca : ""), [raiz, busca, searchable]), onde = Math.min(vez, achados.length - 1), daVez = achados[onde]?.path;
  const ativo = visiveis.find(n => n.path === atual) ?? visiveis[0]!, mostrar = useRef(false), focar = useRef<string>(undefined);

  const linhaDe = (path: string) => arvore.current?.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`);
  /** Leva a um resultado: abre o caminho até ele, e mostra a página em que ele está. */
  const irAo = (i: number, lista = achados) => {
    const achado = lista[i];
    setVez(Math.max(0, i));
    if (!achado) return;
    const faltam = achado.acima.map(a => a.path).filter(p => !conjunto.has(p)), longe = achado.acima.filter(a => a.lugar > (limites[a.path] ?? pageSize));
    if (faltam.length) mudarAbertos([...abertos, ...faltam]);
    if (longe.length) setLimites(l => ({ ...l, ...Object.fromEntries(longe.map(a => [a.path, a.lugar])) }));
    setAtual(achado.path);
    mostrar.current = true;
  };
  useIsoLayoutEffect(() => {
    if (focar.current !== undefined) { linhaDe(focar.current)?.focus(); focar.current = undefined; }
    if (!mostrar.current) return;
    mostrar.current = false;
    const caixa = arvore.current!, linha = linhaDe(atual);
    // Só a lista rola: a página fica onde está.
    if (linha && (linha.offsetTop < caixa.scrollTop || linha.offsetTop + linha.offsetHeight > caixa.scrollTop + caixa.clientHeight)) caixa.scrollTop = linha.offsetTop - caixa.clientHeight / 2;
  });
  useEffect(() => { if (busca) irAo(0); }, []);

  const alternar = ({ path }: No) => mudarAbertos(conjunto.has(path) ? abertos.filter(a => a !== path) : [...abertos, path]);
  const mais = (no: No) => { const pai = no.pai!, tinha = limites[pai] ?? pageSize; setLimites(l => ({ ...l, [pai]: tinha + pageSize })); };
  const usar = (no: No) => {
    if (no.faltam) { const antes = visiveis.indexOf(no); mais(no); setAtual(visiveis[antes - 1]!.path); focar.current = visiveis[antes - 1]!.path; return; }
    setAtual(no.path);
    onSelect?.({ path: no.path, value: no.valor, type: no.tipo });
    if (no.abre) alternar(no);
  };
  const levar = (i: number) => { const no = visiveis[i]; if (no) { setAtual(no.path); linhaDe(no.path)?.focus(); } };
  const teclar = (event: KeyboardEvent<HTMLElement>, no: No, i: number) => {
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return;
    const aberto = conjunto.has(no.path);
    const fazer: (() => void) | undefined = {
      ArrowDown: () => levar(i + 1), ArrowUp: () => levar(i - 1), Home: () => levar(0), End: () => levar(visiveis.length - 1),
      ArrowRight: () => { if (no.abre && !aberto) alternar(no); else if (no.abre) levar(i + 1); },
      ArrowLeft: () => { if (no.abre && aberto) alternar(no); else levar(visiveis.findIndex(n => n.path === no.pai)); },
      Enter: () => usar(no), " ": () => usar(no),
    }[event.key];
    if (fazer) { event.preventDefault(); fazer(); }
  };
  const levarCopia = async (kind: "value" | "path", no: No) => {
    const text = kind === "path" ? no.path : copiavel(no.valor);
    try { await copiar(text); } catch { setAviso("Não foi possível copiar. Selecione o texto e copie."); return; }
    setCopiado(`${kind} ${no.path}`);
    setAviso(kind === "path" ? "Caminho copiado" : "Valor copiado");
    onCopy?.({ kind, path: no.path, text });
  };
  useEffect(() => { if (!copiado) return; const volta = setTimeout(() => { setCopiado(""); setAviso(""); }, 1600); return () => clearTimeout(volta); }, [copiado]);
  const botaoDeCopia = (kind: "value" | "path", no: No, tabIndex?: number) => {
    const nome = kind === "path" ? "Copiar caminho" : "Copiar valor", foi = copiado === `${kind} ${no.path}`, Icone = foi ? Check : kind === "path" ? Link2 : Copy;
    return <button type="button" className={styles.icone} data-feito={foi || undefined} tabIndex={tabIndex} aria-label={nome} title={nome} onClick={event => { event.stopPropagation(); void levarCopia(kind, no); }}><Icone {...traco} size={14} /></button>;
  };

  return (
    <div ref={ref} className={juntar(styles.raiz, className)}>
      <div className={styles.topo}>
        {searchable ? (
          <div className={styles.busca}>
            <Search {...traco} size={16} />
            <input
              type="text" inputMode="search" autoComplete="off" spellCheck={false} placeholder="Buscar no JSON" aria-label="Buscar no JSON" aria-controls={`${id}-arvore`} value={busca}
              onChange={event => { mudarBusca(event.target.value); irAo(0, buscar(raiz, event.target.value)); }}
              onKeyDown={event => {
                if (event.key === "Escape" && busca) { event.preventDefault(); event.stopPropagation(); mudarBusca(""); }
                if (event.key === "Enter" && achados.length && !event.nativeEvent.isComposing) { event.preventDefault(); irAo((onde + (event.shiftKey ? -1 : 1) + achados.length) % achados.length); }
              }}
            />
            {busca.trim() ? (
              <>
                <span className={styles.conta} role="status">{achados.length ? `${onde + 1}/${achados.length}` : "0"}<span className={leitor.srOnly}>{achados.length ? "" : ", nada encontrado"}</span></span>
                {achados.length ? <>
                  <button type="button" className={styles.icone} aria-label="Resultado anterior" onClick={() => irAo((onde - 1 + achados.length) % achados.length)}><ChevronUp {...traco} size={16} /></button>
                  <button type="button" className={styles.icone} aria-label="Próximo resultado" onClick={() => irAo((onde + 1) % achados.length)}><ChevronDown {...traco} size={16} /></button>
                </> : <button type="button" className={styles.icone} aria-label="Limpar a busca" onClick={event => { mudarBusca(""); event.currentTarget.closest("div")!.querySelector("input")!.focus(); }}><X {...traco} size={16} /></button>}
              </>
            ) : null}
          </div>
        ) : <span className={styles.titulo}>{label}</span>}
        <button type="button" className={styles.icone} data-grande="" aria-label="Expandir tudo" title="Expandir tudo" onClick={() => mudarAbertos([...todos(raiz)].filter(n => n.abre).map(n => n.path))}><ChevronsUpDown {...traco} size={16} /></button>
        <button type="button" className={styles.icone} data-grande="" aria-label="Recolher tudo" title="Recolher tudo" onClick={() => { mudarAbertos([]); setAtual(rootName); }}><ChevronsDownUp {...traco} size={16} /></button>
      </div>
      <div ref={arvore} id={`${id}-arvore`} className={styles.arvore} role="tree" aria-label={label} style={{ maxHeight }}>
        {visiveis.map((no, i) => {
          const esta = no === ativo, aberto = no.abre && conjunto.has(no.path), grupo = no.tipo === "object" || no.tipo === "array", achado = busca.trim() !== "" && searchable;
          const comum = { className: styles.linha, role: "treeitem", tabIndex: esta ? 0 : -1, "data-path": no.path, "aria-level": no.nivel + 1, "aria-posinset": no.lugar, "aria-setsize": no.total, "aria-selected": esta, style: { "--_nivel": no.nivel } as CSSProperties, onClick: () => usar(no), onFocus: () => setAtual(no.path), onKeyDown: (event: KeyboardEvent<HTMLElement>) => teclar(event, no, i) };
          if (no.faltam) return <div key={no.path} {...comum} data-mais=""><span className={styles.seta} /><span className={styles.mais}>Mostrar mais {Math.min(pageSize, no.faltam).toLocaleString("pt-BR")}</span><span className={styles.apagado}>{no.faltam === 1 ? "1 oculto" : `${no.faltam.toLocaleString("pt-BR")} ocultos`}</span></div>;
          const chave = String(no.chave), valor = grupo ? "" : curto(texto(no.valor));
          return (
            <div key={no.path} {...comum} data-achado={achado && no.path === daVez ? "" : undefined} aria-expanded={no.abre ? aberto : undefined} aria-label={grupo ? `${chave}, ${no.tipo}, ${contar(no.valor)}` : `${chave}: ${valor}`}>
              <span className={styles.seta} aria-hidden="true">{no.abre ? <ChevronRight {...traco} size={14} /> : null}</span>
              <span className={styles.conteudo}>
                <span className={styles.chave}>{achado && no.nivel ? <Realce texto={chave} quer={busca} /> : chave}{no.nivel || !grupo ? <span className={styles.apagado}>:</span> : null}</span>
                {grupo
                  ? <>{aberto ? null : <span className={styles.apagado}>{no.tipo === "array" ? (no.abre ? "[…]" : "[]") : no.abre ? "{…}" : "{}"}</span>}<span className={styles.quantos}>{contar(no.valor)}</span></>
                  : <span className={styles.valor} data-tipo={no.tipo} title={valor}>{achado ? <Realce texto={valor} quer={busca} /> : valor}</span>}
              </span>
              {copyable ? <span className={styles.copias}>{botaoDeCopia("value", no, esta ? 0 : -1)}{botaoDeCopia("path", no, esta ? 0 : -1)}</span> : null}
            </div>
          );
        })}
      </div>
      {showPath ? <div className={styles.pe}><code title={ativo.path}>{ativo.path}</code><span>{ativo.tipo === "object" || ativo.tipo === "array" ? `${ativo.tipo}, ${contar(ativo.valor)}` : ativo.tipo === "other" ? typeof ativo.valor : ativo.tipo}</span>{copyable ? botaoDeCopia("path", ativo) : null}</div> : null}
      <span className={leitor.srOnly} role="status">{aviso}</span>
    </div>
  );
});

export default JsonViewer;
