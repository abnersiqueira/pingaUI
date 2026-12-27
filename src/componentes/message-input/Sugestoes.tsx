"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { combina, palavras, paraBusca } from "../../pecas/busca";
import { juntar } from "../../pecas/aparencia";
import { useVidro } from "../../pecas/vidro";
import type { Gatilho } from "./rascunho";
import type { MessageInputLabels } from "./textos";
import { areaVisivel } from "../../ganchos/useTeclado";
import styles from "./message-input.module.css";

export interface MessageTriggerItem {
  id: string;
  label: string;
  description?: string;
  /** Foto, ícone ou iniciais, à esquerda. */
  icon?: ReactNode;
}
export interface MessageTrigger {
  char: "@" | "/" | "#";
  /** Nome da lista: "Pessoas", "Comandos". */
  label: string;
  /** A lista, ou uma busca. Uma busca nova cancela o `signal` da anterior. */
  items: MessageTriggerItem[] | ((query: string, signal: AbortSignal) => Promise<MessageTriggerItem[]>);
  /** Com ele é um comando: apaga o que foi digitado e avisa, em vez de pôr uma menção. */
  onSelect?: (item: MessageTriggerItem) => void;
}
export type RenderOption = (item: MessageTriggerItem, state: { active: boolean; query: string }) => ReactNode;

const MAXIMO = 50, ESPERA = 150;
const prontas = new WeakMap<MessageTriggerItem, [string, string]>();
function filtrar(itens: MessageTriggerItem[], query: string) {
  const digitadas = palavras(query);
  if (!digitadas.length) return itens.slice(0, MAXIMO);
  const pelo = (qual: 0 | 1) => itens.filter(i => {
    let textos = prontas.get(i);
    if (!textos) prontas.set(i, textos = [paraBusca(i.label), paraBusca(`${i.label} ${i.description ?? ""}`)]);
    return combina(textos[qual], digitadas);
  });
  // Quem bate pelo nome vem antes de quem só bate pela descrição.
  return [...new Set([...pelo(0), ...pelo(1)])].slice(0, MAXIMO);
}

type Estado = "ready" | "loading" | "error";

/** O que a lista mostra para o gatilho em que o cursor está. */
export function useSugestoes(triggers: MessageTrigger[] | undefined, alvo: Gatilho | null) {
  const gatilho = alvo ? triggers?.find(t => t.char === alvo.char) : undefined, query = alvo?.query ?? "";
  const lista = gatilho?.items, busca = typeof lista === "function";
  const [remoto, setRemoto] = useState<{ itens: MessageTriggerItem[]; estado: Estado }>({ itens: [], estado: "loading" });
  const buscar = useEvento((q: string, signal: AbortSignal) => (lista as (q: string, s: AbortSignal) => Promise<MessageTriggerItem[]>)(q, signal));
  const char = busca ? alvo!.char : "", start = alvo?.start;
  useEffect(() => { if (char) setRemoto({ itens: [], estado: "loading" }); }, [char, start]);
  useEffect(() => {
    if (!char) return;
    const pedido = new AbortController(), { signal } = pedido;
    // Enquanto a nova busca não chega, a lista de antes continua: ela não pisca a cada letra.
    setRemoto(r => ({ ...r, estado: "loading" }));
    const espera = setTimeout(async () => {
      try {
        const itens = await buscar(query, signal);
        if (!signal.aborted) setRemoto({ itens: itens.slice(0, MAXIMO), estado: "ready" });
      } catch { if (!signal.aborted) setRemoto({ itens: [], estado: "error" }); }
    }, query ? ESPERA : 0);
    return () => { clearTimeout(espera); pedido.abort(); };
  }, [char, start, query, buscar]);
  const locais = useMemo(() => Array.isArray(lista) ? filtrar(lista, query) : [], [lista, query]);
  const itens = busca ? remoto.itens : locais, estado: Estado = busca ? remoto.estado : "ready";
  // "@Ana, tudo" que não bate com ninguém é só texto: a lista sai da frente.
  const aberta = Boolean(gatilho) && (itens.length > 0 || !/\s/.test(query));
  return { gatilho, itens, estado, query, aberta };
}

interface SugestoesProps extends ReturnType<typeof useSugestoes> {
  id: string;
  ativa: number;
  raiz: RefObject<HTMLElement | null>;
  textos: MessageInputLabels;
  classes: { list?: string; option?: string };
  renderOption?: RenderOption;
  aoApontar: (indice: number) => void;
  aoEscolher: (item: MessageTriggerItem) => void;
}

export function Sugestoes({ id, gatilho, itens, estado, query, ativa, raiz, textos, classes, renderOption, aoApontar, aoEscolher }: SugestoesProps) {
  const caixa = useRef<HTMLDivElement>(null), vidro = useVidro();
  // Escolhe o lado ao abrir e fica nele. Cabe no que se vê, descontados o teclado e as áreas que cortam ou rolam em volta.
  useIsoLayoutEffect(() => {
    const el = caixa.current!, base = raiz.current!;
    const medir = () => {
      let { topo, fundo } = areaVisivel();
      for (let p = base.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflowY === "visible") continue;
        const r = p.getBoundingClientRect();
        topo = Math.max(topo, r.top); fundo = Math.min(fundo, r.bottom);
      }
      const r = base.getBoundingClientRect(), acima = r.top - topo - 14, abaixo = fundo - r.bottom - 14, sobe = acima >= 220 || acima >= abaixo;
      el.dataset.side = sobe ? "top" : "bottom";
      el.style.maxHeight = `${Math.max(96, Math.min(300, sobe ? acima : abaixo))}px`;
    };
    medir();
    const v = window.visualViewport ?? window;
    v.addEventListener("resize", medir);
    return () => v.removeEventListener("resize", medir);
  }, [raiz]);
  useIsoLayoutEffect(() => { caixa.current!.querySelector("[aria-selected=true]")?.scrollIntoView?.({ block: "nearest" }); }, [ativa, itens]);
  const aviso = estado === "error" ? textos.optionsError : estado === "loading" ? textos.searching : textos.noOptions;
  return (
    // O foco não sai do texto: o clique escolhe sem tirar o cursor do lugar.
    <div ref={caixa} {...vidro.atributos} className={juntar(vidro.classe, styles.lista, classes.list)} onMouseDown={e => e.preventDefault()}>
      <div id={id} role="listbox" aria-label={gatilho!.label} aria-busy={estado === "loading" || undefined}>
        {itens.map((item, i) => (
          <div key={item.id} id={`${id}-${i}`} role="option" aria-selected={i === ativa} className={juntar(styles.opcao, classes.option)} onPointerMove={() => aoApontar(i)} onClick={() => aoEscolher(item)}>
            {renderOption ? renderOption(item, { active: i === ativa, query }) : (
              <>
                {item.icon ? <span className={styles.icone} aria-hidden="true">{item.icon}</span> : null}
                <span className={styles.nome}><b>{item.label}</b>{item.description ? <small>{item.description}</small> : null}</span>
              </>
            )}
          </div>
        ))}
      </div>
      {itens.length ? null : <p className={styles.vazio} data-state={estado}>{aviso}</p>}
    </div>
  );
}
