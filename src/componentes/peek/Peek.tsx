"use client";

import * as Popover from "@radix-ui/react-popover";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type ForwardedRef, type HTMLAttributes, type KeyboardEvent as TeclaReact, type ReactElement, type ReactNode, type RefAttributes, type RefObject,
} from "react";
import { useEsc } from "../../ganchos/useEsc";
import { flushSync } from "react-dom";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { juntar } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { nasce } from "../../pecas/menu";
import toque from "../../pecas/toque.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import { Button } from "../button/Button";
import { matchesShortcut, usePlatform } from "../shortcut-recorder/modelo";
import { digita, focar, focavel, ladoDe, linhaDe, linhaEm, linhasDe, posicao, temDono, visivel, type Lado } from "./linhas";
import styles from "./peek.module.css";
import { padrao, type PeekLabels } from "./textos";
import { useDado } from "./useDado";

export type { PeekLabels };
export type PeekPart = "header" | "title" | "position" | "body";
export type PeekStatus = "ready" | "loading" | "error" | "empty" | "denied";

export interface PeekProps<T = string> extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "title"> {
  /** A caixa em volta da lista. Cada linha dela tem `data-row-id`. */
  container: RefObject<HTMLElement | null>;
  /** O nome do item, que aparece na hora. `undefined` quer dizer que ele não existe mais. */
  title: (id: string) => string | null | undefined;
  /** O conteúdo, só de leitura. Sem `getItem`, recebe o próprio id. */
  children: (item: T, id: string) => ReactNode;
  /** Busca o que a lista não tem. `signal` avisa que a pessoa já passou adiante. Um erro com `status` 403 vira "sem acesso"; `null`, vazio. */
  getItem?: (id: string, signal: AbortSignal) => T | null | undefined | Promise<T | null | undefined>;
  /** Abrir de verdade: Enter ou o botão "Abrir". */
  onOpen?: (id: string) => void;
  /** O item à mostra, quando quem usa controla. `null`: fechada. */
  itemId?: string | null;
  defaultItemId?: string | null;
  onItemIdChange?: (id: string | null) => void;
  /** Mostra e esconde a prévia da linha em foco. `null` desliga. */
  shortcut?: string | null;
  /** Sem ele, a prévia vai para o lado com espaço. */
  side?: Lado;
  labels?: Partial<PeekLabels>;
  classNames?: Partial<Record<PeekPart, string>>;
}

const FOLGA = 12, BORDA = 8, LARGURA = 420, ALTURA = 320;
/** Tecla segurada por mais que isto é uma espiada: some ao soltar. */
const ESPIADA = 300;
const SEGURAR = 450, MEXEU = 10, SOLTOU = 600;
const VOZ = 250;

interface Alvo { linha: HTMLElement; lado: Lado; n: number; total?: number }
interface Dedo { x: number; y: number; id: string; espera: number; abriu: boolean }

function Previa<T = string>({
  container, title, children, getItem, onOpen, itemId, defaultItemId = null, onItemIdChange, shortcut = "space", side, labels, classNames: c = {}, className, onKeyDown, ...props
}: PeekProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const t = { ...padrao, ...labels }, vidro = useVidro("thick"), camada = useCamada(), plataforma = usePlatform();
  const peek = useRef<HTMLDivElement | null>(null), corpo = useRef<HTMLDivElement>(null);
  const [proprio, setProprio] = useState(defaultItemId), id = itemId === undefined ? proprio : itemId;
  const [alvo, setAlvo] = useState<Alvo | null>(null), [fora, setFora] = useState(false);
  const nome = id === null ? undefined : title(id), aberta = Boolean(id !== null && alvo && nome);
  const { resposta, repetir } = useDado(aberta ? id : null, getItem);

  /** O id cuja linha já esteve na tela, e o lugar dela: se sumir, é porque saiu da lista. */
  const visto = useRef<{ id: string; ordem: number } | null>(null), focoNaLista = useRef(false);
  /** Quanto a prévia mede. Guardado, porque ler no meio da troca obrigaria o navegador a refazer o desenho duas vezes. */
  const medida = useRef({ largura: LARGURA, altura: ALTURA, corpo: 0 });
  const achar = (area: HTMLElement, linha: HTMLElement) => (a: Alvo | null): Alvo => {
    const [n, total] = posicao(area, linha), { largura, altura } = medida.current;
    const lado = side ?? ladoDe(visivel(linha).getBoundingClientRect(), largura + FOLGA + BORDA, altura + FOLGA + BORDA, a?.lado);
    return a?.linha === linha && a.lado === lado && a.n === n && a.total === total ? a : { linha, lado, n, total };
  };
  const mudar = (novo: string | null) => {
    if (novo === id) return;
    // Junto com o id, para trocar numa pintura só. Controlada, quem usa pode recusar, e a linha espera o id chegar.
    const linha = novo !== null && itemId === undefined && linhaDe(container.current, novo);
    if (linha) setAlvo(achar(container.current!, linha));
    if (novo === null && peek.current?.contains(document.activeElement) && alvo) focar(alvo.linha);
    setProprio(novo);
    onItemIdChange?.(novo);
  };
  const abrir = (qual = id!) => { mudar(null); onOpen!(qual); };

  const procurar = useEvento(() => {
    if (id === null) { visto.current = null; return; }
    const area = container.current, linha = linhaDe(area, id);
    if (linha) {
      visto.current = { id, ordem: linhasDe(area!).indexOf(linha) };
      setAlvo(achar(area!, linha));
      return;
    }
    const antes = visto.current;
    setAlvo(null);
    if (antes?.id !== id) return;
    visto.current = null;
    mudar(null);
    const perdido = document.activeElement === document.body || peek.current?.contains(document.activeElement);
    if (!area || !focoNaLista.current || !perdido) return;
    const ficaram = linhasDe(area), vizinha = ficaram[Math.min(antes.ordem, ficaram.length - 1)];
    if (vizinha) { focar(vizinha); return; }
    if (area.tabIndex < 0) area.tabIndex = -1;
    area.focus({ preventScroll: true });
  });
  // Antes da pintura, para a prévia já nascer na linha certa.
  useIsoLayoutEffect(procurar, [id, procurar]);
  useEffect(() => {
    if (id === null) return;
    // Na primeira vez, o ref da lista só fica pronto depois dos efeitos de layout.
    procurar();
    const area = container.current;
    if (!area) return;
    const olho = new MutationObserver(procurar);
    olho.observe(area, { childList: true, subtree: true, attributeFilter: ["data-row-id", "aria-rowindex", "aria-rowcount", "aria-posinset"] });
    addEventListener("resize", procurar);
    return () => { olho.disconnect(); removeEventListener("resize", procurar); };
  }, [id, container, procurar]);

  const linha = aberta ? alvo!.linha : null;
  useIsoLayoutEffect(() => {
    if (!linha) return;
    linha.dataset.peek = "open";
    return () => { delete linha.dataset.peek; };
  }, [linha]);
  // A linha rolou para fora da vista: a pessoa foi olhar outra coisa.
  const saiu = useEvento(() => mudar(null));
  useEffect(() => {
    if (!linha || typeof IntersectionObserver === "undefined") return;
    let esteve = false;
    const olho = new IntersectionObserver(vistas => {
      const agora = vistas.at(-1)!.isIntersecting;
      setFora(!agora);
      if (!agora && esteve) saiu();
      esteve ||= agora;
    });
    olho.observe(linha);
    return () => olho.disconnect();
  }, [linha, saiu]);

  const tecla = useRef<{ code: string; desde: number; abriu: boolean } | null>(null), ponteiro = useRef(false), dedo = useRef<Dedo | null>(null), ignorar = useRef(0);
  /** O foco já andou, e a prévia ainda vai atrás: vale a linha em foco. */
  const indo = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A hora é a da tecla, e não a de agora: num aparelho lento, um toque curto chega aqui atrasado e pareceria uma espiada.
  const soltar = (e: Event) => {
    const t = tecla.current;
    tecla.current = null;
    if (t?.abriu && e.timeStamp - t.desde > ESPIADA) mudar(null);
  };
  const teclar = useEvento((e: KeyboardEvent) => {
    ponteiro.current = false;
    if (e.repeat && e.code === tecla.current?.code) { e.preventDefault(); return; }
    const foco = e.target as Element, area = container.current, atual = linhaEm(area, foco);
    // Na subida e na janela: a lista ouve antes, e fica com a tecla que for dela.
    if (e.defaultPrevented || e.isComposing || !atual) return;
    if (shortcut && matchesShortcut(e, shortcut, plataforma) && !temDono(foco, e.key)) {
      e.preventDefault();
      if (e.repeat) return;
      const novo = atual.dataset.rowId!, abriu = !aberta || (id !== novo && !indo.current);
      tecla.current = { code: e.code, desde: e.timeStamp, abriu };
      mudar(abriu ? novo : null);
      return;
    }
    if (!aberta || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (passo && !digita(foco)) {
      e.preventDefault();
      const todas = linhasDe(area!), proxima = todas[todas.indexOf(atual) + passo];
      if (proxima) focar(proxima);
    } else if (e.key === "Enter" && onOpen && !temDono(foco, e.key)) {
      e.preventDefault();
      abrir(atual.dataset.rowId!);
    } else if (e.key === "Tab" && foco === focavel(atual)) {
      e.preventDefault();
      (corpo.current!.querySelector<HTMLElement>("[data-repetir]") ?? corpo.current!).focus();
    }
  });
  const seguir = useEvento((foco: EventTarget | null) => {
    indo.current = undefined;
    // Sem `visto`, o item acabou de sair da lista, e a prévia não pula para o vizinho.
    const nova = aberta && visto.current && linhaEm(container.current, foco)?.dataset.rowId;
    if (nova) mudar(nova);
  });
  const mostrarNoToque = useEvento((qual: string) => { dedo.current!.abriu = true; mudar(qual); });
  const largar = useEvento(soltar);
  useEffect(() => {
    const fim = new AbortController(), sinal = { signal: fim.signal }, antes = { capture: true, signal: fim.signal };
    const area = () => container.current;
    addEventListener("keydown", teclar, sinal);
    addEventListener("keyup", e => { if (e.code === tecla.current?.code) largar(e); }, sinal);
    addEventListener("blur", largar, sinal);
    document.addEventListener("focusin", e => {
      focoNaLista.current = Boolean(area()?.contains(e.target as Node) || peek.current?.contains(e.target as Node));
      // Com o ponteiro, quem troca é o clique: o botão da linha age antes, e um que liga e desliga não se desfaz.
      if (ponteiro.current) return;
      // Seta segurada num aparelho lento: o navegador atende as teclas antes deste relógio, e a prévia só monta a linha em que o foco parou.
      clearTimeout(indo.current);
      indo.current = setTimeout(seguir, 0, e.target);
    }, sinal);
    addEventListener("click", e => { seguir(e.target); }, sinal);

    const cancelar = () => { if (dedo.current) clearTimeout(dedo.current.espera); dedo.current = null; };
    addEventListener("pointerdown", e => {
      ponteiro.current = true;
      cancelar();
      ignorar.current = 0;
      const embaixo = e.pointerType === "touch" && !digita(e.target as Element) ? linhaEm(area(), e.target)?.dataset.rowId : undefined;
      if (embaixo) dedo.current = { x: e.clientX, y: e.clientY, id: embaixo, abriu: false, espera: window.setTimeout(mostrarNoToque, SEGURAR, embaixo) };
    }, antes);
    addEventListener("pointermove", e => { const d = dedo.current; if (d && !d.abriu && Math.hypot(e.clientX - d.x, e.clientY - d.y) >= MEXEU) cancelar(); }, antes);
    addEventListener("pointercancel", cancelar, antes);
    addEventListener("pointerup", () => { if (dedo.current?.abriu) ignorar.current = performance.now() + SOLTOU; cancelar(); }, antes);
    // Soltar o dedo não é clicar na linha.
    addEventListener("click", e => { if (e.detail && performance.now() < ignorar.current) { e.preventDefault(); e.stopPropagation(); } ignorar.current = 0; }, antes);
    // O sistema pode chamar o menu dele antes dos 450 ms.
    addEventListener("contextmenu", e => { const d = dedo.current; if (!d) return; e.preventDefault(); clearTimeout(d.espera); if (!d.abriu) mostrarNoToque(d.id); }, antes);
    return () => { fim.abort(); clearTimeout(indo.current); cancelar(); };
  }, [container, teclar, largar, seguir, mostrarNoToque]);
  // No toque, segurar o texto da linha não o seleciona.
  useEffect(() => {
    const area = container.current;
    area?.toggleAttribute("data-peek-list", true);
    return () => { area?.removeAttribute("data-peek-list"); };
  }, [container]);

  useEsc(aberta, () => {
    const foco = document.activeElement;
    if (!foco || foco !== document.body && !peek.current?.contains(foco) && !(container.current?.contains(foco) && !digita(foco))) return false;
    mudar(null);
  });
  useGuardarFoco(corpo);

  const conteudo = !aberta ? null : !getItem ? children(id as T, id!) : resposta && "item" in resposta && resposta.item != null ? children(resposta.item, id!) : null;
  const erro = resposta && "erro" in resposta ? resposta.erro as { status?: unknown } | null | undefined : undefined;
  const status: PeekStatus = getItem && !resposta ? "loading" : resposta && "erro" in resposta ? (erro?.status === 403 ? "denied" : "error") : conteudo == null ? "empty" : "ready";
  const lugar = alvo && alvo.total !== 1 ? t.position(alvo.n, alvo.total) : "", problema = status === "ready" || status === "loading" ? "" : t[status];

  const [fala, setFala] = useState(""), apresentada = useRef(false);
  const dito = aberta ? `${nome}${lugar && `, ${lugar}`}${problema && `. ${problema}`}` : "";
  useEffect(() => {
    if (!dito) { apresentada.current = false; setFala(""); return; }
    const espera = setTimeout(() => { setFala(apresentada.current ? dito : `${dito}. ${t.hint}`); apresentada.current = true; }, VOZ);
    return () => clearTimeout(espera);
  }, [dito, t.hint]);

  const rolou = useRef(false);
  useIsoLayoutEffect(() => { if (rolou.current && corpo.current) corpo.current.scrollTop = 0; rolou.current = false; }, [id]);
  const medir = useEvento(() => {
    const no = peek.current;
    // A altura é a que ela teria com espaço: cortada, a prévia não saberia que cabe do outro lado.
    const sobra = corpo.current ? corpo.current.scrollHeight - corpo.current.clientHeight : 0;
    if (no) medida.current = { largura: no.offsetWidth || LARGURA, altura: no.offsetHeight ? Math.min(no.offsetHeight + sobra, innerHeight * .6) : ALTURA, corpo: status === "ready" ? corpo.current!.offsetHeight : medida.current.corpo };
  });
  const olhoDaMedida = useRef<ResizeObserver>(undefined);

  const prender = useCallback((no: HTMLDivElement | null) => {
    peek.current = no;
    if (typeof ref === "function") ref(no); else if (ref) ref.current = no;
    // Só agora se sabe quanto ela mede.
    olhoDaMedida.current?.disconnect();
    if (!no) return;
    medir();
    procurar();
    // Depois do desenho pronto, medir não custa outro. Se o conteúdo novo só cabe do outro lado, muda antes de aparecer.
    (olhoDaMedida.current = new ResizeObserver(() => { medir(); flushSync(procurar); })).observe(no);
  }, [ref, medir, procurar]);
  /** No toque não há setas. */
  const vizinha = (passo: number) => {
    const todas = linhasDe(container.current!), proxima = todas[todas.indexOf(alvo!.linha) + passo];
    if (!proxima) return;
    proxima.scrollIntoView?.({ block: "nearest", behavior: "instant" });
    mudar(proxima.dataset.rowId!);
  };
  const presa = alvo?.linha, ancora = useMemo(() => ({ current: presa ? visivel(presa) : null }), [presa]);

  const teclarDentro = (e: TeclaReact<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.key !== "Tab" || e.defaultPrevented || !alvo) return;
    const todos = [...e.currentTarget.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [tabindex]")].filter(n => n.tabIndex >= 0 && !n.matches(":disabled") && n.checkVisibility?.() !== false);
    if (document.activeElement !== todos.at(e.shiftKey ? 0 : -1)) return;
    // A prévia mora no fim da página: sair dela é voltar à linha e, no Tab, deixar o navegador seguir dali.
    if (e.shiftKey) e.preventDefault();
    focar(alvo.linha);
  };
  /** O clique num botão da prévia não tira o foco da lista. */
  const ficar = { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() };

  const desenho = aberta ? (
    <>
      <div className={juntar(styles.cabecalho, c.header)}>
        <span className={juntar(styles.titulo, c.title)}>{nome}</span>
        <span className={juntar(styles.posicao, c.position)}>{lugar}</span>
        {onOpen ? <Button size="sm" variant="secondary" {...ficar} onClick={() => abrir()}>{t.open}<kbd className={styles.tecla} aria-hidden="true">↵</kbd></Button> : null}
        <button type="button" className={juntar(toque.toque, fechar.fechar)} aria-label={t.close} {...ficar} onClick={() => mudar(null)}><X size={16} {...traco} /></button>
      </div>
      <div ref={corpo} role="group" aria-label={nome!} aria-busy={status === "loading" || undefined} tabIndex={0} onScroll={() => { rolou.current = true; }} className={juntar(styles.corpo, c.body)} style={status === "loading" && medida.current.corpo ? { height: medida.current.corpo } : undefined}>
        {/* Cada item tem o próprio nó: nada do anterior continua. */}
        <div key={`${id}${status}`} className={getItem && styles.chega} data-face={status}>
          {status === "ready" ? conteudo : status === "loading" ? <><span className={leitor.srOnly}>{t.loading}</span>{Array.from({ length: 5 }, (_, i) => <i key={i} className={styles.osso} />)}</> : (
            <>
              <p>{status === "empty" ? null : <MarcaSituacao status={status} />}{problema}</p>
              {status === "error" ? <Button size="sm" variant="secondary" data-repetir="" {...ficar} onClick={repetir}>{t.retry}</Button> : null}
            </>
          )}
        </div>
      </div>
      {lugar ? (
        <div className={styles.troca}>
          <button type="button" className={toque.toque} aria-disabled={alvo!.n === 1 || undefined} onClick={() => vizinha(-1)}><ChevronLeft size={18} {...traco} />{t.previous}</button>
          <span aria-hidden="true">{lugar}</span>
          <button type="button" className={toque.toque} aria-disabled={alvo!.n === alvo!.total || undefined} onClick={() => vizinha(1)}>{t.next}<ChevronRight size={18} {...traco} /></button>
        </div>
      ) : null}
    </>
  ) : null;
  // Na saída, fica o último desenho: o item pode nem existir mais.
  const ultimo = useRef(desenho);
  useIsoLayoutEffect(() => { if (desenho) ultimo.current = desenho; });

  return (
    <>
      <span role="status" className={leitor.srOnly}>{fala}</span>
      <Popover.Root open={aberta}>
        <Popover.Anchor virtualRef={ancora as RefObject<ReturnType<typeof visivel>>} />
        <Popover.Portal container={camada}>
          <Popover.Content
            {...props} {...vidro.atributos}
            ref={prender} role="region" aria-label={nome ?? undefined} data-status={status} data-fora={fora || undefined}
            className={juntar(vidro.classe, nasce, styles.peek, className)}
            side={alvo?.lado} align={alvo?.lado === "bottom" || alvo?.lado === "top" ? "end" : "start"} sideOffset={FOLGA} collisionPadding={BORDA}
            // A linha anda sem avisar: a lista rola, reordena, muda de altura.
            updatePositionStrategy={fora ? "optimized" : "always"}
            onOpenAutoFocus={e => e.preventDefault()} onCloseAutoFocus={e => e.preventDefault()} onEscapeKeyDown={e => e.preventDefault()}
            onInteractOutside={e => { e.preventDefault(); if (!container.current?.contains(e.target as Node)) mudar(null); }}
            onKeyDown={teclarDentro}
          >
            <DentroDoVidro>{desenho ?? ultimo.current}</DentroDoVidro>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}

/** A prévia de um item de lista ou tabela, presa à linha: Espaço mostra, as setas trocam, Enter abre de verdade. */
export const Peek = forwardRef(Previa) as unknown as (<T = string>(props: PeekProps<T> & RefAttributes<HTMLDivElement>) => ReactElement) & { displayName?: string };
Peek.displayName = "Peek";
