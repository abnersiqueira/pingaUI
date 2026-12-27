"use client";

import { Milestone } from "lucide-react";
import { memo, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { juntar } from "../../pecas/aparencia";
import { useVidro } from "../../pecas/vidro";
import { Acao } from "./Mensagem";
import type { ConversationLabels, ConversationMomentKind, ConversationPart } from "./tipos";
import styles from "./conversation.module.css";

export interface Momento { id: string; chave: string; label: string; kind: ConversationMomentKind | "match" }
export interface Marca { y: number; itens: Momento[] }

/** Menos que isto entre duas marcas, e o dedo ou o mouse erra: viram uma. */
const PASSO = 24, NA_DICA = 4;
/** Numa marca de várias, manda o que pede ação. */
const ordem = ["approval", "unread", "handoff", "match", "note", "file"];

/** `itens` na ordem da conversa; `meio` diz em que altura dela cada um está, de 0 a 1. */
export function agrupar(itens: readonly Momento[], altura: number, meio: (chave: string) => number) {
  const marcas: Marca[] = [];
  for (const item of itens) {
    const y = Math.round(Math.min(Math.max(meio(item.chave) * altura, PASSO / 2), altura - PASSO / 2)), ultima = marcas.at(-1);
    if (ultima && y - ultima.y < PASSO) ultima.itens.push(item); else marcas.push({ y, itens: [item] });
  }
  return marcas;
}

interface Comuns { ir: (item: Momento) => void; quando: (chave: string) => string; t: ConversationLabels; classes: Partial<Record<ConversationPart, string>> }

export const Trilho = memo(function Trilho({ marcas, altura, ir, quando, t, classes }: Comuns & { marcas: readonly Marca[]; altura: number }) {
  const caixa = useRef<HTMLDivElement>(null), vidro = useVidro("thin");
  const [parada, setParada] = useState(""), [aberta, setAberta] = useState(""), [vez, setVez] = useState({ id: "", n: -1 });
  useEsc(aberta !== "", () => setAberta(""));
  // A marca guarda o nome do momento onde o foco parou: se ela se junta a outra, o foco continua nela.
  const nome = ({ itens }: Marca) => (itens.some(i => i.id === parada) ? parada : itens[0]!.id), nomes = marcas.map(nome);
  const naVez = nomes.includes(parada) ? parada : nomes.at(-1);
  const dizer = (i: Momento) => [i.label, quando(i.chave)].filter(Boolean).join(", ");
  const teclar = (e: KeyboardEvent) => {
    const fim = nomes.length - 1, i = nomes.indexOf(naVez!), para = ({ ArrowUp: Math.max(i - 1, 0), ArrowDown: Math.min(i + 1, fim), Home: 0, End: fim } as Record<string, number>)[e.key];
    if (para === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    caixa.current!.querySelectorAll("button")[para]!.focus({ preventScroll: true });
  };
  return (
    <div ref={caixa} role="toolbar" aria-orientation="vertical" aria-label={t.moments} className={juntar(styles.trilho, classes.moments)} onKeyDown={teclar}>
      {marcas.map((marca, k) => {
        const { y, itens } = marca, id = nomes[k]!, n = vez.id === id ? vez.n % itens.length : -1, varios = itens.length > 1;
        // A dica anda junto com quem percorre uma marca de muitos.
        const de = Math.max(0, Math.min(n - NA_DICA + 1, itens.length - NA_DICA)), vistos = itens.slice(de, de + NA_DICA), resto = itens.length - vistos.length;
        const dica = aberta === id ? (
          <div {...vidro.atributos} aria-hidden="true" className={juntar(vidro.classe, styles.dica)} data-edge={y < 72 ? "start" : y > altura - 72 ? "end" : undefined}>
            {vistos.map(i => <span key={i.id} data-now={(varios && itens[n] === i) || undefined}><i className={styles.sinal} data-kind={i.kind} /><b>{i.label}</b><time>{quando(i.chave)}</time></span>)}
            {resto ? <small>{t.moreMoments(resto)}</small> : null}
          </div>
        ) : null;
        return (
          <div key={id} className={styles.marca} style={{ "--_y": `${y}px` } as CSSProperties} onPointerEnter={e => { if (e.pointerType === "mouse") setAberta(id); }} onPointerLeave={() => setAberta("")}>
            <button
              type="button" className={classes.moment} tabIndex={id === naVez ? 0 : -1}
              aria-label={[...itens.slice(0, NA_DICA).map(dizer), itens.length > NA_DICA ? t.moreMoments(itens.length - NA_DICA) : ""].filter(Boolean).join("; ")}
              onFocus={() => { setParada(id); setAberta(id); }} onBlur={() => setAberta("")}
              onClick={() => { setVez({ id, n: n + 1 }); ir(itens[(n + 1) % itens.length]!); }}
            >
              <i className={styles.sinal} data-kind={ordem.find(o => itens.some(i => i.kind === o))}>{varios ? (itens.length > 99 ? "99+" : itens.length) : null}</i>
            </button>
            {dica}
          </div>
        );
      })}
    </div>
  );
});

/** No toque, onde não há como passar o mouse, os mesmos momentos por um botão no cabeçalho. */
export function Momentos({ itens, ir, quando, t, classes }: Comuns & { itens: readonly Momento[] }) {
  const [aberto, setAberto] = useState(false), caixa = useRef<HTMLDivElement>(null), botao = useRef<HTMLButtonElement>(null), vidro = useVidro(), id = useId();
  const fechar = () => { setAberto(false); botao.current?.focus({ preventScroll: true }); };
  useEsc(aberto, fechar);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: Event) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    for (const tipo of ["pointerdown", "focusin"]) document.addEventListener(tipo, fora);
    return () => { for (const tipo of ["pointerdown", "focusin"]) document.removeEventListener(tipo, fora); };
  }, [aberto]);
  return (
    <div ref={caixa} className={styles.momentos}>
      <Acao ref={botao} nome={t.moments} Icone={Milestone} aria-expanded={aberto} aria-controls={aberto ? id : undefined} onClick={() => setAberto(a => !a)} />
      {aberto ? (
        <ul id={id} {...vidro.atributos} aria-label={t.moments} className={juntar(vidro.classe, styles.caixa, classes.moments)}>
          {itens.map(i => <li key={i.id}><button type="button" className={classes.moment} onClick={() => { fechar(); ir(i); }}><i className={styles.sinal} data-kind={i.kind} /><b>{i.label}</b><time>{quando(i.chave)}</time></button></li>)}
        </ul>
      ) : null}
    </div>
  );
}
