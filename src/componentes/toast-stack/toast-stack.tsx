"use client";

import { Check, CircleAlert, Info, TriangleAlert, X } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { inerte } from "../../lib/inerte";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import indicador from "../../pecas/indicador.module.css";
import { aoParar } from "../../pecas/ritmo";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Troca } from "../../pecas/Troca";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { Button } from "../button/Button";
import styles from "./toast-stack.module.css";

export type ToastType = "success" | "info" | "warning" | "error" | "loading";
export interface ToastAction {
  label: string;
  /** Recebe o id do aviso, que fecha em seguida. */
  onClick: (id: string) => void;
}
export interface ToastStackOptions {
  /** Repetido, atualiza o aviso que já está na tela. */
  id?: string;
  type?: ToastType;
  title: string;
  description?: string;
  action?: ToastAction;
  /** Em ms. `Infinity` deixa até alguém fechar. */
  duration?: number;
}
export interface ToastStackApi {
  /** Mostra um aviso e devolve o id dele. */
  toast: (options: ToastStackOptions) => string;
  /** Muda um aviso na tela; o tempo dele recomeça. */
  update: (id: string, patch: Partial<Omit<ToastStackOptions, "id">>) => void;
  /** Sem id, fecha todos. */
  dismiss: (id?: string) => void;
}
export interface ToastStackProviderProps {
  children: ReactNode;
  duration?: number;
  /** Quantos avisos guardar. Além disso, os mais antigos saem. */
  limit?: number;
}
export interface ToastStackProps {
  label?: string;
  position?: "bottom-right" | "bottom-center" | "bottom-left";
  /** Prende a pilha à caixa em volta, em vez da janela. */
  contained?: boolean;
  visibleToasts?: number;
  /** Alt+T leva o foco à pilha. */
  hotkey?: boolean;
  className?: string;
}

interface Aviso extends ToastStackOptions { id: string; vez: number; saindo?: boolean }
interface Guarda { avisos: Aviso[]; duracao: number; api: ToastStackApi; tirar: (id: string) => void }
const Contexto = createContext<Guarda | null>(null);
const usarGuarda = () => { const guarda = useContext(Contexto); if (!guarda) throw new Error("useToastStack e ToastStack precisam de um ToastStackProvider em volta."); return guarda; };

export function ToastStackProvider({ children, duration = 5000, limit = 12 }: ToastStackProviderProps) {
  const [avisos, setAvisos] = useState<Aviso[]>([]), conta = useRef(0);
  const limitar = useEvento((lista: Aviso[]) => { let vivos = 0; return lista.map(a => (a.saindo || ++vivos <= limit ? a : { ...a, saindo: true })); });
  // Do mais novo ao mais antigo.
  const fixo = useMemo(() => {
    const api: ToastStackApi = {
      toast: opcoes => {
        const id = opcoes.id ?? `aviso-${++conta.current}`;
        setAvisos(lista => (lista.some(a => a.id === id && !a.saindo) ? lista.map(a => (a.id === id ? { ...opcoes, id, vez: a.vez + 1 } : a)) : limitar([{ ...opcoes, id, vez: 0 }, ...lista.filter(a => a.id !== id)])));
        return id;
      },
      update: (id, novo) => setAvisos(lista => lista.map(a => (a.id === id && !a.saindo ? { ...a, ...novo, vez: a.vez + 1 } : a))),
      dismiss: id => setAvisos(lista => lista.map(a => (id === undefined || a.id === id ? { ...a, saindo: true } : a))),
    };
    return { api, tirar: (id: string) => setAvisos(lista => lista.filter(a => a.id !== id || !a.saindo)) };
  }, [limitar]);
  return <Contexto.Provider value={useMemo(() => ({ ...fixo, avisos, duracao: duration }), [fixo, avisos, duration])}>{children}</Contexto.Provider>;
}

export function useToastStack(): ToastStackApi & { count: number } {
  const { api, avisos } = usarGuarda(), count = avisos.filter(a => !a.saindo).length;
  return useMemo(() => ({ ...api, count }), [api, count]);
}

const tipos = { success: ["Sucesso", Check], info: ["Informação", Info], warning: ["Atenção", TriangleAlert], error: ["Erro", CircleAlert], loading: ["Em andamento", null] } as const;

function Item({ aviso, lugar, aberta, visivel, pausado, acima, frente, aoMedir }: { aviso: Aviso; lugar: number; aberta: boolean; visivel: boolean; pausado: boolean; acima: number; frente: number; aoMedir: (id: string, altura: number | null) => void }) {
  const { duracao, api, tirar } = usarGuarda(), no = useRef<HTMLLIElement>(null), conteudo = useRef<HTMLDivElement>(null), vidro = useVidro("regular");
  const { id, type = "info", title, description, action, saindo, vez } = aviso, [nome, Icone] = tipos[type], dura = aviso.duration ?? (type === "loading" ? Infinity : duracao), relogio = useRef({ vez: -1, dura, resta: dura });
  useEffect(() => {
    // Aqui, e não num efeito à parte: a limpeza do anterior ainda desconta o tempo que passou.
    if (relogio.current.vez !== vez || relogio.current.dura !== dura) relogio.current = { vez, dura, resta: dura };
    if (pausado || saindo || !Number.isFinite(dura)) return;
    const de = performance.now(), espera = setTimeout(() => api.dismiss(id), relogio.current.resta);
    return () => { clearTimeout(espera); relogio.current.resta = Math.max(0, relogio.current.resta - (performance.now() - de)); };
  }, [api, dura, id, pausado, saindo, vez]);
  useIsoLayoutEffect(() => {
    const el = conteudo.current!, medir = () => aoMedir(id, el.offsetHeight);
    medir();
    const olho = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(medir);
    olho?.observe(el);
    return () => { olho?.disconnect(); aoMedir(id, null); };
  }, [aoMedir, id]);
  useEffect(() => { if (saindo) return aoParar(no.current, () => tirar(id)); }, [saindo, id, tirar]);

  const solto = aberta || lugar === 0;
  return (
    <li ref={no} className={styles.aviso} data-front={lugar === 0} data-expanded={aberta} data-visivel={visivel || undefined} data-saindo={saindo || undefined} inert={inerte(!visivel || saindo)} style={{ "--_lugar": lugar, "--_acima": `${acima}px`, "--_frente": `${frente}px`, zIndex: 100 - lugar } as CSSProperties}>
      <div className={juntar(vidro.classe, styles.caixa)} {...vidro.atributos} data-depth={lugar && !aberta ? "" : vidro.atributos["data-depth"]}>
        <DentroDoVidro>
          <div ref={conteudo} className={styles.conteudo} data-solto={solto || undefined}>
            <Troca chave={type} className={styles.icone}><span data-type={type} aria-hidden="true">{Icone ? <Icone {...traco} size={18} /> : <span className={indicador.spinner} data-spinning="" />}</span></Troca>
            <div className={styles.texto}><p><span className={leitor.srOnly}>{nome}: </span>{title}</p>{description ? <p>{description}</p> : null}</div>
            {action ? <Button variant="secondary" size="sm" onClick={() => { action.onClick(id); api.dismiss(id); }}>{action.label}</Button> : null}
            <button type="button" className={juntar(toque.toque, fechar.fechar)} aria-label="Dispensar notificação" onClick={() => api.dismiss(id)}><X {...traco} size={16} /></button>
          </div>
        </DentroDoVidro>
      </div>
    </li>
  );
}

export function ToastStack({ label = "Notificações", position = "bottom-right", contained = false, visibleToasts = 3, hotkey = true, className }: ToastStackProps) {
  const { avisos } = usarGuarda(), raiz = useRef<HTMLElement>(null), voltar = useRef<HTMLElement | null>(null);
  const [mouse, setMouse] = useState(false), [foco, setFoco] = useState(false), [dedo, setDedo] = useState(false), [escondida, setEscondida] = useState(false), [alturas, setAlturas] = useState<Record<string, number>>({});
  const vivos = avisos.filter(a => !a.saindo), aberta = vivos.length > 0 && (mouse || foco || dedo), GAP = 8;
  const medir = useEvento((id: string, altura: number | null) => setAlturas(a => { if (altura === (a[id] ?? null)) return a; const { [id]: _, ...resto } = a; return altura === null ? resto : { ...resto, [id]: altura }; }));
  // O último a sair leva junto o mouse e o foco: sem isto, o próximo aviso já chegaria parado.
  if (!vivos.length && (mouse || foco || dedo)) { setMouse(false); setFoco(false); setDedo(false); }
  useEffect(() => {
    const ver = () => setEscondida(document.hidden), fora = (e: PointerEvent) => { if (!raiz.current?.contains(e.target as Node)) setDedo(false); };
    document.addEventListener("visibilitychange", ver);
    document.addEventListener("pointerdown", fora);
    return () => { document.removeEventListener("visibilitychange", ver); document.removeEventListener("pointerdown", fora); };
  }, []);
  useEffect(() => {
    if (!hotkey) return;
    const teclar = (e: KeyboardEvent) => {
      // `code`: no Mac, Alt+T escreve outro caractere.
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.code !== "KeyT" || !raiz.current?.querySelector("li")) return;
      e.preventDefault();
      if (!raiz.current.contains(document.activeElement)) voltar.current = document.activeElement as HTMLElement | null;
      raiz.current.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", teclar);
    return () => document.removeEventListener("keydown", teclar);
  }, [hotkey]);
  // O aviso em foco saiu: o foco fica na pilha, ou volta de onde veio quando ela acaba.
  useIsoLayoutEffect(() => {
    const alvo = document.activeElement;
    if (!foco || (alvo !== document.body && !alvo?.closest("[data-saindo]"))) return;
    if (vivos.length) raiz.current?.focus({ preventScroll: true }); else voltar.current?.focus({ preventScroll: true });
  }, [avisos]);

  let soma = 0, lugar = 0;
  const frente = alturas[vivos[0]?.id ?? ""] ?? 0;
  return (
    <section ref={raiz} tabIndex={-1} aria-label={hotkey ? `${label} (Alt+T)` : label} aria-live="polite" aria-relevant="additions text" aria-atomic="false" className={juntar(styles.raiz, className)} data-position={position} data-contained={contained || undefined}
      onKeyDown={e => { if (e.key === "Escape" && foco) { e.stopPropagation(); (voltar.current?.isConnected ? voltar.current : (e.target as HTMLElement)).focus({ preventScroll: true }); if (!voltar.current) (e.target as HTMLElement).blur(); } }}
      onFocus={e => { if (e.relatedTarget instanceof HTMLElement && !e.currentTarget.contains(e.relatedTarget)) voltar.current = e.relatedTarget; setFoco(true); }} onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setFoco(false); }}>
      <ol data-expanded={aberta} style={{ height: aberta ? vivos.slice(0, visibleToasts).reduce((s, a) => s + (alturas[a.id] ?? 0) + GAP, -GAP) : frente }}
        onPointerEnter={e => { if (e.pointerType === "mouse") setMouse(true); }} onPointerLeave={() => setMouse(false)} onPointerDown={e => { if (e.pointerType !== "mouse") setDedo(true); }}>
        {avisos.map(a => {
          const meu = lugar, acima = soma;
          if (!a.saindo) { lugar++; soma += (alturas[a.id] ?? 0) + GAP; }
          return <Item key={a.id} aviso={a} lugar={meu} aberta={aberta} visivel={meu < visibleToasts} pausado={aberta || escondida} acima={acima} frente={frente} aoMedir={medir} />;
        })}
      </ol>
    </section>
  );
}

export default ToastStack;
