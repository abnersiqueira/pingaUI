"use client";

import { Search, X } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { inerte } from "../../lib/inerte";
import { Ancorado, opcaoDeLista } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { acharTrecho } from "../../pecas/busca";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { mover } from "../../pecas/opcoes";
import { Realce } from "../../pecas/Realce";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./expanding-search.module.css";

export interface ExpandingSearchItem {
  id: string;
  title: string;
  /** Texto curto no fim da linha. */
  meta?: string;
  group?: string;
  icon?: ReactNode;
  /** Outras palavras que acham o item. */
  keywords?: string[];
}
export interface ExpandingSearchProps {
  label: string;
  items: ExpandingSearchItem[];
  /** O que aparece antes de digitar. */
  suggestions?: ExpandingSearchItem[];
  suggestionsLabel?: string;
  placeholder?: string;
  onSelect?: (item: ExpandingSearchItem) => void;
  onExpandedChange?: (expanded: boolean) => void;
  /** Largura aberta, em px. Em espaço menor, ocupa o que há. */
  expandedWidth?: number;
  maxResults?: number;
  /** O lado que fica parado enquanto o campo cresce. */
  anchor?: "start" | "center" | "end";
  emptyHint?: string;
  className?: string;
}

const nenhum: ExpandingSearchItem[] = [];

/** Primeiro o título que começa com a busca, depois o que tem a palavra, e por fim as palavras-chave. */
const peso = (item: ExpandingSearchItem, quer: string) => {
  const trecho = acharTrecho(item.title, quer);
  if (trecho) return trecho[0] === 0 ? 0 : 1;
  return item.keywords?.some(k => acharTrecho(k, quer)) || (item.meta && acharTrecho(item.meta, quer)) ? 2 : 3;
};

export function ExpandingSearch({ label, items, suggestions = nenhum, suggestionsLabel = "Recentes", placeholder = label, onSelect, onExpandedChange, expandedWidth = 360, maxResults = 6, anchor = "end", emptyHint = "Tente uma palavra mais curta ou confira a grafia.", className }: ExpandingSearchProps) {
  const id = useId(), lista = `${id}-lista`, caixa = useRef<HTMLDivElement>(null), botao = useRef<HTMLButtonElement>(null), campo = useRef<HTMLInputElement>(null), voltar = useRef(false);
  const [aberta, setAberta] = useState(false), [texto, setTexto] = useState(""), [ativa, setAtiva] = useState(-1), quer = texto.trim();
  const achados = quer ? items.map((item, i) => ({ item, i, p: peso(item, quer) })).filter(a => a.p < 3).sort((a, b) => a.p - b.p || a.i - b.i).slice(0, maxResults).map(a => a.item) : suggestions;
  const grupos: { nome?: string; itens: ExpandingSearchItem[] }[] = [];
  for (const item of achados) { const nome = quer ? item.group : suggestionsLabel, g = grupos.find(x => x.nome === nome); if (g) g.itens.push(item); else grupos.push({ nome, itens: [item] }); }
  const ordem = grupos.flatMap(g => g.itens), painel = aberta && (quer !== "" || ordem.length > 0), idDe = (i: number) => `${id}-opcao-${i}`, ativo = painel && ordem[ativa] ? idDe(ativa) : undefined;

  const mudar = (abre: boolean) => { if (abre === aberta) return; setAberta(abre); setTexto(""); setAtiva(-1); onExpandedChange?.(abre); };
  const recolher = (focar: boolean) => { voltar.current = focar; mudar(false); };
  useIsoLayoutEffect(() => {
    if (aberta) campo.current?.focus({ preventScroll: true }); else if (voltar.current) { voltar.current = false; botao.current?.focus({ preventScroll: true }); }
  }, [aberta]);
  const escolher = (item?: ExpandingSearchItem) => { if (!item) return; recolher(true); onSelect?.(item); };
  const teclar = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") { event.preventDefault(); escolher(ordem[ativa]); return; }
    if (!painel || !ordem.length) return;
    const novo = mover(event.key, ativa, ordem.map(o => ({ label: o.title })), true);
    if (novo !== undefined) { event.preventDefault(); setAtiva(novo); }
  };
  // Com texto, o Esc limpa; sem, recolhe. A janela em volta continua aberta.
  useEsc(aberta, () => { if (document.activeElement !== campo.current) return false; if (texto) { setTexto(""); setAtiva(-1); } else recolher(true); });
  let n = 0;
  const vazio = quer && !ordem.length;
  return (
    <div className={juntar(styles.raiz, className)} data-anchor={anchor}>
      <div ref={caixa} className={styles.caixa} data-expanded={aberta || undefined} style={{ "--_largura": `${expandedWidth}px` } as CSSProperties} onBlur={event => { if (aberta && !texto && !caixa.current!.contains(event.relatedTarget)) recolher(false); }}>
        <Search {...traco} className={styles.lupa} />
        <input
          ref={campo} type="text" role="combobox" className={styles.digita} inert={inerte(!aberta)} placeholder={placeholder} aria-label={label} aria-expanded={painel} aria-autocomplete="list" aria-controls={painel && !vazio ? lista : undefined} aria-activedescendant={ativo}
          autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" value={texto} onChange={event => { setTexto(event.target.value); setAtiva(event.target.value.trim() ? 0 : -1); }} onKeyDown={teclar}
        />
        {aberta ? null : <button ref={botao} type="button" className={styles.abrir} aria-label={label} onClick={() => mudar(true)} />}
        {texto ? <button type="button" tabIndex={-1} className={juntar(fechar.fechar, styles.limpar)} aria-label="Limpar busca" onMouseDown={event => event.preventDefault()} onClick={() => { setTexto(""); setAtiva(-1); campo.current?.focus(); }}><X {...traco} size={14} /></button> : null}
      </div>
      <Ancorado aberto={painel} aoFechar={motivo => { if (motivo === "fora") recolher(false); }} ancora={caixa} volta={campo} className={styles.painel} ativa={ativo} conteudo={quer}>
        {vazio ? <div className={styles.nada}><strong>Nenhum resultado para “{quer}”</strong><span>{emptyHint}</span></div> : (
          <div id={lista} role="listbox" aria-label={quer ? `Resultados para ${quer}` : suggestionsLabel}>
            {grupos.map((g, k) => (
              <div key={g.nome ?? k} role={g.nome ? "group" : "presentation"} aria-labelledby={g.nome ? `${lista}-${k}` : undefined} className={styles.grupo}>
                {g.nome ? <div id={`${lista}-${k}`} className={styles.nome} role="presentation">{g.nome}</div> : null}
                {g.itens.map(item => {
                  const i = n++;
                  return (
                    <div key={item.id} id={idDe(i)} role="option" className={juntar(opcaoDeLista, styles.opcao)} aria-selected={i === ativa} data-active={i === ativa || undefined} onPointerMove={event => { if (event.pointerType === "mouse" && i !== ativa) setAtiva(i); }} onClick={() => escolher(item)}>
                      {item.icon ? <span className={styles.icone} aria-hidden="true">{item.icon}</span> : null}
                      <span className={styles.titulo}><Realce texto={item.title} quer={quer} /></span>
                      {item.meta ? <span className={styles.meta}>{item.meta}</span> : null}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </Ancorado>
      <span className={leitor.srOnly} role="status">{!aberta ? "" : vazio ? `Nenhum resultado para ${quer}` : quer ? ordem.length === 1 ? "1 resultado" : `${ordem.length} resultados` : ordem.length ? `${suggestionsLabel}: ${ordem.length}` : ""}</span>
    </div>
  );
}
