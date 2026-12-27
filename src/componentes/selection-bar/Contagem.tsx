"use client";

import { ChevronUp, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Ancorado } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import toque from "../../pecas/toque.module.css";
import styles from "./selection-bar.module.css";
import { numero, type SelectionBarLabels } from "./textos";
import type { SelectionBarItem } from "./tipos";

/** Mais que isto ninguém confere um por um, e a página pesaria. */
const LIMITE = 100;
const ABRE = 180, FECHA = 160;

interface ListaProps { itens: readonly SelectionBarItem[]; total: number; aoTirar?: (id: string) => void; textos: SelectionBarLabels }
function Lista({ itens, total, aoTirar, textos: t }: ListaProps) {
  const lista = useRef<HTMLUListElement>(null), voltar = useRef<number | null>(null);
  const botoes = () => [...lista.current!.querySelectorAll("button")];
  // Quem tirou um item pelo teclado continua no lugar dele, agora do seguinte.
  useIsoLayoutEffect(() => {
    if (voltar.current === null) return;
    const todos = botoes();
    todos[Math.min(voltar.current, todos.length - 1)]?.focus();
    voltar.current = null;
  }, [itens]);
  const teclar = (e: KeyboardEvent) => {
    const todos = botoes(), i = todos.indexOf(e.target as HTMLButtonElement);
    const para = ({ ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: todos.length - 1 } as Record<string, number>)[e.key];
    if (i < 0 || para === undefined) return;
    e.preventDefault();
    todos[Math.max(0, Math.min(para, todos.length - 1))]!.focus();
  };
  const faltam = total - Math.min(itens.length, LIMITE);
  return (
    <>
      <ul ref={lista} role="list" className={styles.lista} onKeyDown={teclar}>
        {itens.slice(0, LIMITE).map((item, i) => (
          <li key={item.id}>
            <span>{item.label}{item.detail ? <small>{item.detail}</small> : null}</span>
            {aoTirar ? <button type="button" className={juntar(toque.toque, fechar.fechar)} aria-label={t.remove(item.label)} onClick={e => { if (document.activeElement === e.currentTarget) voltar.current = i; aoTirar(item.id); }}><X size={14} {...traco} /></button> : null}
          </li>
        ))}
      </ul>
      {faltam > 0 ? <p className={styles.faltam}>{t.others(numero(faltam))}</p> : null}
    </>
  );
}

interface Props extends Omit<ListaProps, "itens"> {
  itens?: readonly SelectionBarItem[];
  desenhar?: () => ReactNode;
  /** O texto sem animação, que dá nome ao botão. */
  nome: string;
  titulo: string;
  className?: string;
  classePainel?: string;
  children: ReactNode;
}
/** O texto que diz sobre o que se vai agir. Com itens, ele abre a lista: pelo ponteiro parado, pelo foco ou por um clique, que também leva o foco a ela. */
export function Contagem({ itens, desenhar, total, aoTirar, nome, titulo, className, classePainel, children, textos }: Props) {
  const botao = useRef<HTMLButtonElement>(null), relogio = useRef(0), quieto = useRef(false), segurado = useRef(false), idPainel = useId();
  const [aberto, setAberto] = useState<false | "passagem" | "fixo">(false);
  useEffect(() => () => clearTimeout(relogio.current), []);
  if (!itens && !desenhar) return <span className={juntar(styles.conta, className)}>{children}</span>;

  const depois = (fazer: () => void, ms: number) => { clearTimeout(relogio.current); relogio.current = window.setTimeout(fazer, ms); };
  const comMouse = (fazer: () => void) => (e: PointerEvent) => { if (e.pointerType !== "touch") fazer(); };
  const entrar = () => { const painel = document.getElementById(idPainel); (painel?.querySelector<HTMLElement>("button, a[href], input, [tabindex]") ?? painel)?.focus({ preventScroll: true }); };
  /** Devolver o foco à contagem não é pedir a lista de novo. */
  const largar = () => { clearTimeout(relogio.current); quieto.current = true; setAberto(false); setTimeout(() => { quieto.current = false; }); };
  const ficar = comMouse(() => clearTimeout(relogio.current)), deixar = () => depois(() => { if (!segurado.current) setAberto(a => (a === "passagem" ? false : a)); }, FECHA), sair = comMouse(deixar);
  /** Depois de tirar um item, o painel fica até o ponteiro andar para fora dele: o botão que sumiu não é uma saída. */
  const tirar = aoTirar && ((id: string) => {
    aoTirar(id);
    segurado.current = true;
    addEventListener("pointermove", e => {
      segurado.current = false;
      if (![botao.current, document.getElementById(idPainel)].some(no => no?.contains(e.target as Node))) deixar();
    }, { capture: true, once: true });
  });
  return (
    <>
      <button
        ref={botao} type="button" className={juntar(toque.toque, styles.conta, className)} aria-label={`${nome}. ${textos.showItems}`} aria-expanded={Boolean(aberto)} aria-controls={aberto ? idPainel : undefined}
        onPointerEnter={comMouse(() => depois(() => setAberto(a => a || "passagem"), ABRE))} onPointerLeave={sair}
        onFocus={e => { if (!quieto.current && e.currentTarget.matches(":focus-visible")) setAberto(a => a || "passagem"); }}
        onKeyDown={e => { if (e.key === "ArrowDown" && aberto) { e.preventDefault(); setAberto("fixo"); entrar(); } }}
        onClick={() => { clearTimeout(relogio.current); if (aberto === "fixo") { largar(); return; } setAberto("fixo"); if (aberto) entrar(); }}
      >
        {children}<ChevronUp size={14} {...traco} data-aberto={aberto ? "" : undefined} />
      </button>
      <Ancorado
        id={idPainel} role="group" aria-label={titulo} tabIndex={-1} className={juntar(styles.painel, classePainel)} aberto={Boolean(aberto)} ancora={botao} side="top" align="start"
        aoFocar={aberto === "fixo" ? entrar : undefined} aoFechar={largar} onPointerEnter={ficar} onPointerLeave={sair}
      >
        {desenhar ? desenhar() : <Lista {...{ itens: itens!, total, aoTirar: tirar, textos }} />}
      </Ancorado>
    </>
  );
}
