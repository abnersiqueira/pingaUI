"use client";

import { ChevronsLeftRight, ChevronsRightLeft, GripVertical, Plus, X } from "lucide-react";
import { forwardRef, startTransition, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type ForwardedRef, type KeyboardEvent, type ReactElement, type RefAttributes } from "react";
import { createPortal } from "react-dom";
import { useEsc } from "../../ganchos/useEsc";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { inerte } from "../../lib/inerte";
import { juntar } from "../../pecas/aparencia";
import { deslizar } from "../../pecas/deslizar";
import { traco } from "../../pecas/icone";
import { Leitura } from "../../pecas/Leitura";
import leitor from "../../pecas/so-leitor.module.css";
import painel from "../../pecas/painel.module.css";
import { ritmo } from "../../pecas/ritmo";
import { usePegar, type Pegada } from "../../pecas/usePegar";
import { useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import { Sugestao } from "./Cartao";
import styles from "./kanban.module.css";
import { Lista, type Proposta } from "./Lista";
import { lugarDe, mover, vizinho, type KanbanPlace, type Quadro, type Seta } from "./mover";
import { padrao, type KanbanLabels } from "./textos";
import type { KanbanMove, KanbanProps, KanbanSuggestion } from "./tipos";

export type { KanbanLabels, KanbanPlace };
export type { KanbanColumn, KanbanMove, KanbanPart, KanbanProps, KanbanSuggestion, KanbanSummary } from "./tipos";

interface NaMao { id: string; para: KanbanPlace; pegada?: Pegada }
/** O que a faixa diz do último movimento. `de` só existe no que deu certo. */
interface Aviso { id: string; de?: KanbanPlace; para: KanbanPlace; origem?: KanbanSuggestion; desfazia?: boolean }
const setas = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const campos = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
/** Até aqui, todos os cartões entram de uma vez. Acima, cada coluna começa com um lote e se completa sem travar a tela. */
const MUITOS = 200, LOTE = 20;

// Pelos filhos diretos, e nunca por querySelectorAll: com 1.000 cartões, ele percorre o quadro inteiro a cada passo do arraste.
const colunasDe = (raiz: HTMLElement | null) => [...raiz?.firstElementChild?.children ?? []] as HTMLElement[];
const listaDe = (coluna: HTMLElement) => [...coluna.children].find(el => el.localName === "ul") as HTMLElement | undefined;
/** O primeiro da lista que atende. Eles estão em ordem de altura na tela, e por isso basta medir alguns. */
const primeiro = (itens: HTMLCollection, atende: (el: HTMLElement) => boolean) => {
  let de = 0, ate = itens.length;
  while (de < ate) { const meio = (de + ate) >> 1; if (atende(itens[meio] as HTMLElement)) ate = meio; else de = meio + 1; }
  return de;
};

function QuadroDeCartoes<T>({
  label, columns, items, getItemId, getItemColumn, getItemLabel, renderItem, onMove, canMove, appearance, columnSummary, renderColumnHeader, renderColumnFooter, columnActions,
  onAddItem, collapsible = false, collapsed, defaultCollapsed, onCollapsedChange, suggestions, onSuggestionReject, undoable = false, loading = false, emptyMessage = "Nenhum cartão",
  height, labels, classNames, className, style, onKeyDown, ...props
}: KanbanProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const camada = useCamada(), vidro = useVidro(), c = classNames ?? {};
  const textos = useMemo<KanbanLabels>(() => ({ ...padrao, ...labels }), [labels]);
  const raiz = useRef<HTMLDivElement>(null), fantasma = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => raiz.current!);
  const [naMao, setNaMao] = useState<NaMao | null>(null);
  const [pendentes, setPendentes] = useState<ReadonlyMap<string, KanbanPlace>>(new Map());
  const [anuncio, setAnuncio] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [interno, setInterno] = useState(defaultCollapsed ?? []);
  /** Depois de soltar com o ponteiro, a cópia desce até o lugar do cartão. */
  const [pousando, setPousando] = useState<Pegada | null>(null);
  const focar = useRef<string | null>(null);
  const instrucoes = useId(), prefixo = useId();

  const { porId, base } = useMemo(() => {
    const porId = new Map(items.map(i => [getItemId(i), i]));
    const base: Quadro = Object.fromEntries(columns.map(c => [c.id, []]));
    for (const [id, item] of porId) base[getItemColumn(item)]?.push(id);
    return { porId, base };
  }, [items, columns, getItemId, getItemColumn]);
  // O que o sistema ainda não respondeu fica por cima do que ele mandou.
  const salvo = useMemo(() => [...pendentes].reduce((q, [id, lugar]) => mover(q, id, lugar), base), [base, pendentes]);
  const mao = naMao && porId.has(naMao.id) ? naMao : null;
  const quadro = useMemo(() => (mao ? mover(salvo, mao.id, mao.para) : salvo), [salvo, mao?.id, mao?.para]);
  const nome = (id: string) => getItemLabel(porId.get(id)!), titulo = (coluna: string) => columns.find(c => c.id === coluna)?.title ?? "";
  const aceita = (id: string, coluna: string) => {
    if (lugarDe(salvo, id)?.column === coluna) return true;
    const { limit } = columns.find(c => c.id === coluna)!;
    return (limit === undefined || salvo[coluna]!.length < limit) && (canMove?.(porId.get(id)!, coluna) ?? true);
  };
  const recolhidas = collapsible ? collapsed ?? interno : [];
  const alternar = (id: string) => {
    const novas = recolhidas.includes(id) ? recolhidas.filter(r => r !== id) : [...recolhidas, id];
    if (!collapsed) setInterno(novas);
    onCollapsedChange?.(novas);
  };
  const propostas = useMemo(() => {
    const mapa = new Map<string, Proposta>();
    for (const s of suggestions ?? []) {
      // Some a que já foi atendida e a que fala de um cartão ou de uma coluna que não existe.
      const onde = porId.has(s.itemId) && lugarDe(salvo, s.itemId);
      if (onde && onde.column !== s.to && salvo[s.to] && !mapa.has(s.itemId)) mapa.set(s.itemId, { sugestao: s, destino: titulo(s.to), bloqueada: !aceita(s.itemId, s.to) });
    }
    return mapa;
  }, [suggestions, salvo, porId, columns, canMove]);

  const muitos = items.length > MUITOS, maior = Math.max(0, ...Object.values(quadro).map(ids => ids.length));
  const [prontos, setProntos] = useState(LOTE);
  useEffect(() => { if (muitos && prontos < maior) startTransition(() => setProntos(n => n + LOTE * 2)); }, [muitos, prontos, maior]);

  const acharColuna = (id?: string) => colunasDe(raiz.current).find(el => el.dataset.coluna === id);
  // O pedaço à mostra de cada coluna, o mesmo enquanto ela e o tamanho não mudam.
  const cortes = useRef(new WeakMap<string[], string[]>());
  const cortar = (ids: string[]) => {
    const antes = cortes.current.get(ids);
    if (antes?.length === prontos) return antes;
    const corte = ids.slice(0, prontos);
    cortes.current.set(ids, corte);
    return corte;
  };
  const achar = (id: string) => {
    for (const coluna of colunasDe(raiz.current)) for (const el of listaDe(coluna)?.children ?? []) if ((el as HTMLElement).dataset.cartao === id) return el as HTMLElement;
  };
  const focarCartao = (id: string, mostrar = true) => {
    const cartao = achar(id), alvo = cartao?.querySelector<HTMLElement>("[data-alca]") ?? acharColuna(lugarDe(quadro, id)?.column)?.querySelector<HTMLElement>("[data-recolher]");
    // Com o cartão já à vista, a página não anda: ao focar, o navegador centralizaria.
    alvo?.focus({ preventScroll: Boolean(appearance) });
    if (appearance && mostrar) (cartao ?? alvo)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };

  // Onde estão os cartões à vista, e um pouco além, medidos antes e depois de cada mudança. offsetTop não conta os que ainda deslizam.
  const tops = useRef(new Map<string, { el: HTMLElement; coluna: string; top: number }>()), chave = useRef(""), medido = useRef(false);
  const medir = () => {
    const novos: typeof tops.current = new Map();
    for (const coluna of colunasDe(raiz.current)) {
      const lista = listaDe(coluna);
      if (!lista) continue;
      const r = lista.getBoundingClientRect(), topo = r.top - lista.scrollTop, de = Math.max(0, r.top) - 160, ate = Math.min(innerHeight, r.bottom) + 160;
      for (let i = primeiro(lista.children, el => topo + el.offsetTop + el.offsetHeight > de); i < lista.children.length; i++) {
        const el = lista.children[i] as HTMLElement, top = el.offsetTop;
        if (topo + top > ate) break;
        if (el.dataset.cartao !== undefined) novos.set(el.dataset.cartao, { el, coluna: coluna.dataset.coluna!, top });
      }
    }
    tops.current = novos;
    medido.current = true;
  };

  const levar = (id: string, para: KanbanPlace) => {
    if (mao && mao.para.column === para.column && mao.para.index === para.index) return;
    medir();
    setNaMao(atual => atual && { ...atual, para });
    if (para.index >= prontos) setProntos(para.index + LOTE);
    const depois = mover(salvo, id, para)[para.column]!;
    setAnuncio(textos.moved(nome(id), titulo(para.column), depois.indexOf(id) + 1, depois.length));
  };
  /** Sem ponteiro, a cópia sai de onde o cartão está e voa até o lugar novo. */
  const voar = (id: string) => {
    const r = achar(id)?.getBoundingClientRect();
    if (!r) return;
    ultimo.current = { x: r.left, y: r.top };
    giro.current = 0;
    setPousando({ id, x: r.left, y: r.top, dx: 0, dy: 0, width: r.width, height: 0 });
  };
  const salvar = (id: string, para: KanbanPlace, extra: Pick<KanbanMove<T>, "suggestion" | "undo"> = {}) => {
    const item = porId.get(id)!, de = lugarDe(salvo, id)!, resumo = { id, para, origem: extra.suggestion, desfazia: extra.undo };
    const falhou = () => {
      if (raiz.current?.contains(document.activeElement)) focar.current = id;
      setAnuncio(textos.failed(nome(id), titulo(de.column)));
      if (undoable || appearance) setAviso(resumo);
    };
    const tirar = () => setPendentes(p => { const novo = new Map(p); novo.delete(id); return novo; });
    const dito = extra.undo ? textos.canceled(nome(id), titulo(para.column)) : textos.dropped(nome(id), titulo(para.column));
    const deuCerto = () => { if (undoable && !extra.undo) { setAviso({ ...resumo, de }); setAnuncio(`${dito} ${textos.undoHint}`); } };
    medir();
    if (para.index >= prontos) setProntos(para.index + LOTE);
    setAviso(null);
    setAnuncio(dito);
    try {
      const resposta = onMove({ item, itemId: id, from: de, to: para, ...extra });
      if (!(resposta instanceof Promise)) { deuCerto(); return; }
      setPendentes(p => new Map(p).set(id, para));
      resposta.then(() => { tirar(); deuCerto(); }, () => { medir(); if (appearance) voar(id); falhou(); tirar(); });
    } catch { falhou(); }
  };
  const soltar = (vale: boolean, para = mao?.para) => {
    medir();
    setNaMao(null);
    if (!mao || !para) return;
    const { id } = mao, de = lugarDe(salvo, id)!;
    if (!mao.pegada) focar.current = id;
    if (!vale || (de.column === para.column && de.index === para.index)) { setAnuncio(textos.canceled(nome(id), titulo(de.column))); return; }
    if (appearance && !mao.pegada && para !== mao.para) voar(id);
    salvar(id, para);
  };
  /** Um movimento de um clique só: aceitar uma sugestão, desfazer ou tentar de novo. */
  const irPara = (id: string, para: KanbanPlace, extra?: Parameters<typeof salvar>[2]) => { focar.current = id; voar(id); salvar(id, para, extra); };

  /** A coluna e a posição sob o centro da cópia. */
  const sob = (id: string, x: number, y: number): KanbanPlace | null => {
    let perto: HTMLElement | undefined, menor = Infinity;
    for (const el of colunasDe(raiz.current)) {
      const r = el.getBoundingClientRect(), distancia = Math.max(r.left - x, x - r.right, 0);
      if (distancia < menor && aceita(id, el.dataset.coluna!)) { menor = distancia; perto = el; }
    }
    if (!perto) return null;
    const column = perto.dataset.coluna!, lista = listaDe(perto);
    // Recolhida, ela recebe no fim.
    if (!lista) return { column, index: salvo[column]!.filter(i => i !== id).length };
    const topo = lista.getBoundingClientRect().top - lista.scrollTop;
    const passaram = primeiro(lista.children, el => topo + el.offsetTop + el.offsetHeight / 2 >= y);
    return { column, index: [...lista.children].slice(0, passaram).filter(el => (el as HTMLElement).dataset.cartao !== undefined && (el as HTMLElement).dataset.cartao !== id).length };
  };
  const listaEm = (x: number) => colunasDe(raiz.current).map(listaDe).find(ul => { const c = ul?.getBoundingClientRect(); return c && x >= c.left && x <= c.right; });
  const rolar = (x: number, y: number) => {
    const area = raiz.current!.firstElementChild as HTMLElement, r = area.getBoundingClientRect(), passo = (d: number) => Math.max(0, 48 - d) / 4;
    area.scrollLeft += passo(r.right - x) - passo(x - r.left);
    scrollBy(0, passo(innerHeight - y) - passo(y));
    const lista = listaEm(x);
    if (lista) { const c = lista.getBoundingClientRect(); lista.scrollTop += passo(c.bottom - y) - passo(y - c.top); }
  };

  const acoes = useRef<Parameters<typeof usePegar>[0]["current"]>(null!);
  const ultimo = useRef<{ x: number; y: number }>({ x: 0, y: 0 }), giro = useRef(0);
  useIsoLayoutEffect(() => {
    acoes.current = {
      pegar: pegada => {
        ultimo.current = pegada;
        giro.current = 0;
        setPousando(null);
        setNaMao({ id: pegada.id, para: lugarDe(salvo, pegada.id)!, pegada });
        setAnuncio(textos.picked(nome(pegada.id)));
      },
      arrastar: (x, y) => {
        if (!mao?.pegada || !raiz.current) return;
        const { id, dx, dy, height: altura } = mao.pegada;
        // O cartão se inclina para onde vai, e se apruma quando o ponteiro para.
        giro.current += (1 + Math.max(-4, Math.min(4, (x - ultimo.current.x) / 2)) - giro.current) / 6;
        ultimo.current = { x, y };
        if (fantasma.current) {
          fantasma.current.style.translate = `${x - dx}px ${y - dy}px`;
          if (appearance) fantasma.current.style.rotate = `calc(${giro.current.toFixed(2)}deg * var(--g-shift))`;
        }
        rolar(x, y);
        const lugar = sob(id, x, y - dy + altura / 2);
        if (lugar) levar(id, lugar);
      },
      soltar: vale => { if (mao?.pegada) setPousando({ ...mao.pegada, ...ultimo.current }); soltar(vale); },
    };
  });
  const comecar = usePegar(acoes);

  // Durante o arraste, a cortina fica sob o ponteiro, e a roda do mouse não chegaria à lista.
  const comPonteiro = Boolean(mao?.pegada);
  const rodar = useEvento((e: WheelEvent) => {
    const lista = listaEm(e.clientX), antes = lista?.scrollTop;
    if (!lista || e.ctrlKey) return;
    lista.scrollTop += e.deltaY;
    if (lista.scrollTop !== antes) e.preventDefault();
  });
  useEffect(() => {
    if (!comPonteiro) return;
    // O Firefox continuaria a seleção de texto começada ao apertar.
    const naoSelecionar = (e: Event) => e.preventDefault();
    getSelection()?.removeAllRanges();
    addEventListener("wheel", rodar, { passive: false });
    addEventListener("mousemove", naoSelecionar);
    return () => { removeEventListener("wheel", rodar); removeEventListener("mousemove", naoSelecionar); };
  }, [comPonteiro, rodar]);

  // Os vizinhos abrem lugar deslizando. Só dentro da coluna: quem muda de coluna é outro elemento.
  const ordem = `${JSON.stringify([quadro, [...propostas.values()].map(p => [p.sugestao.itemId, p.sugestao.to, p.bloqueada])])}${comPonteiro}`;
  useIsoLayoutEffect(() => {
    const antes = tops.current, mudou = chave.current !== ordem, porNos = medido.current;
    medir();
    medido.current = false;
    chave.current = ordem;
    // Com muitos, os que nunca apareceram têm altura estimada: sem medir logo antes, o deslize partiria do lugar errado.
    if (!mudou || (muitos && !porNos)) return;
    const movimentos: [HTMLElement, number][] = [];
    for (const [id, { el, coluna, top }] of tops.current) { const velho = antes.get(id); if (velho?.coluna === coluna) movimentos.push([el, velho.top - top]); }
    deslizar(movimentos);
  });

  // Mudar de coluna recria o cartão, e o foco se perderia.
  const visto = useRef("");
  useIsoLayoutEffect(() => {
    const peloBotao = mao && !mao.pegada, id = peloBotao ? mao.id : focar.current, onde = peloBotao ? `${id} ${mao.para.column} ${mao.para.index}` : "", andou = !onde || onde !== visto.current;
    visto.current = onde;
    if (!id) return;
    focar.current = null;
    if (!raiz.current!.querySelector("[data-faixa]")?.contains(document.activeElement) || !mao) focarCartao(id, andou);
  });
  useGuardarFoco(raiz);

  useIsoLayoutEffect(() => {
    const copia = fantasma.current;
    if (!pousando || !copia) return;
    const cartao = achar(pousando.id), destino = cartao ?? acharColuna(lugarDe(quadro, pousando.id)?.column);
    const tempo = ritmo(copia, "--g-spring");
    if (!destino || !copia.animate || !(tempo.duration > 0)) { setPousando(null); return; }
    // Pelo offset: o cartão ainda pode estar deslizando.
    const lista = (cartao ? cartao.parentElement! : destino).getBoundingClientRect();
    const x = lista.left + (cartao?.offsetLeft ?? 0), y = lista.top + (cartao ? cartao.offsetTop - cartao.parentElement!.scrollTop : 0);
    const animacao = copia.animate({ translate: [copia.style.translate, `${x}px ${y}px`], rotate: [`${appearance ? giro.current : 0}deg`, "0deg"], opacity: [1, cartao ? 1 : 0] }, { ...tempo, fill: "forwards" });
    animacao.onfinish = () => setPousando(null);
    return () => animacao.cancel();
  }, [pousando]);

  // Pego pelo botão: apertar uma coluna leva o cartão ao fim dela; apertar fora ou levar o foco embora devolve.
  const comBotao = Boolean(mao && !mao.pegada);
  useEsc(comBotao, () => soltar(false));
  const noFim = (id: string, coluna: string): KanbanPlace => ({ column: coluna, index: salvo[coluna]!.filter(i => i !== id).length });
  const escolher = useEvento((alvo: Element, aperto: boolean) => {
    if (!mao || alvo === raiz.current || alvo.closest("[data-faixa]") || alvo.closest("[data-cartao]")?.getAttribute("data-cartao") === mao.id) return false;
    const coluna = aperto && raiz.current!.contains(alvo) ? alvo.closest<HTMLElement>("[data-coluna]")?.dataset.coluna : undefined;
    if (coluna === undefined) { soltar(false); if (!aperto) focar.current = null; return false; }
    if (aceita(mao.id, coluna)) soltar(true, noFim(mao.id, coluna));
    return true;
  });
  useEffect(() => {
    if (!comBotao) return;
    // No toque, só o clique decide: encostar pode ser o começo de uma rolagem.
    let toque = false;
    const apertar = (e: Event) => {
      if (e.type === "pointercancel") { toque = false; return; }
      if (e.type === "pointerdown") { toque = (e as PointerEvent).pointerType === "touch"; if (toque) return; } else if (!toque) return;
      toque = false;
      if (escolher(e.target as Element, true)) { e.preventDefault(); e.stopPropagation(); }
    };
    const mudarFoco = (e: FocusEvent) => { if (!toque) escolher(e.target as Element, false); };
    const tipos = ["pointerdown", "pointercancel", "click"];
    for (const tipo of tipos) addEventListener(tipo, apertar, true);
    document.addEventListener("focusin", mudarFoco);
    return () => { for (const tipo of tipos) removeEventListener(tipo, apertar, true); document.removeEventListener("focusin", mudarFoco); };
  }, [comBotao, escolher]);

  const aoApertar = useEvento<Parameters<typeof comecar>, void>((e, id) => { if (!pendentes.has(id) && !comBotao) comecar(e, id); });
  const aoAcionar = useEvento((id: string) => {
    if (pendentes.has(id)) return;
    if (mao?.id === id) { soltar(true); return; }
    setNaMao({ id, para: lugarDe(salvo, id)! });
    setAnuncio(textos.picked(nome(id)));
  });
  const aoTeclar = useEvento((e: KeyboardEvent, id: string) => {
    if (mao?.id !== id || !setas.includes(e.key)) return;
    e.preventDefault();
    const para = vizinho(quadro, columns.map(c => c.id), mao.para, e.key as Seta, c => aceita(id, c));
    if (para) levar(id, para);
  });
  const aoDecidir = useEvento((s: KanbanSuggestion, aceitar: boolean) => {
    if (aceitar) irPara(s.itemId, { column: s.to, index: Math.min(s.index ?? 0, salvo[s.to]!.length) }, { suggestion: s });
    else { medir(); focarCartao(s.itemId); onSuggestionReject!(s); }
  });

  // O movimento da faixa pode ter perdido o sentido: o cartão saiu dali, sumiu, ou a coluna de antes não o aceita.
  const vale = aviso && !mao && porId.has(aviso.id) && !pendentes.has(aviso.id) && (!aviso.de || (lugarDe(salvo, aviso.id)?.column === aviso.para.column && aceita(aviso.id, aviso.de.column))) ? aviso : null;
  const desfazer = () => irPara(vale!.id, vale!.de!, { undo: true });
  const fecharAviso = () => { setAviso(null); if (vale && raiz.current!.querySelector("[data-faixa]")?.contains(document.activeElement)) focarCartao(vale.id); };
  const teclarNoQuadro = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || !vale) return;
    const alvo = e.target as Element;
    if (e.key === "Escape" && alvo.closest("[data-faixa]")) { e.stopPropagation(); fecharAviso(); }
    else if (vale.de && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "z" && !alvo.closest(campos)) { e.preventDefault(); desfazer(); }
  };

  const copia = mao?.pegada ?? pousando, itemDaCopia = copia && porId.get(copia.id), esperando = loading && !items.length, propostaDaCopia = mao?.pegada && propostas.get(mao.id);
  return (
    <div
      role="group" aria-label={label} aria-busy={loading || undefined} tabIndex={-1} {...props} ref={raiz} onKeyDown={teclarNoQuadro} className={juntar(styles.kanban, appearance && painel.painel, className)} style={{ height, ...style }}
      data-appearance={appearance} data-muitos={muitos || undefined}
    >
      <div className={juntar(styles.colunas, c.columns)} data-mexendo={comPonteiro || pousando ? true : undefined}>
        {columns.map(coluna => {
          const ids = quadro[coluna.id]!, idTitulo = `${prefixo}-${coluna.id}`, contagem = textos.count(ids.length, coluna.limit), cheia = coluna.limit !== undefined && ids.length >= coluna.limit;
          // Pelo teclado, a coluna recolhida abre enquanto o cartão passa: fechada, o foco se perderia.
          const fechada = recolhidas.includes(coluna.id), recolhida = fechada && !(comBotao && mao!.para.column === coluna.id), proprio = !recolhida && renderColumnHeader;
          const seus = columnSummary || renderColumnHeader || renderColumnFooter ? ids.map(id => porId.get(id)!) : [], resumo = recolhida ? null : columnSummary?.(coluna, seus);
          const visiveis = muitos && ids.length > prontos ? cortar(ids) : ids, aqui = mao?.para.column === coluna.id, vazia = !ids.length && !esperando && ![...propostas.values()].some(p => p.sugestao.to === coluna.id && !p.bloqueada);
          const Dobra = fechada ? ChevronsLeftRight : ChevronsRightLeft;
          return (
            <section
              key={coluna.id} data-coluna={coluna.id} className={juntar(styles.coluna, c.column)} aria-label={`${coluna.title}, ${contagem}`} style={coluna.color ? { "--g-kanban-color": coluna.color } as CSSProperties : undefined}
              data-alvo={mao?.para.column === coluna.id || undefined} data-fechada={(mao && !aceita(mao.id, coluna.id)) || undefined} data-recolhida={recolhida || undefined}
            >
              <header className={juntar(styles.cabecalho, c.header)}>
                {proprio ? <div className={styles.proprio}>{proprio(coluna, seus)}</div> : (
                  <>
                    {coluna.color ? <i className={styles.cor} aria-hidden="true" /> : null}
                    <span id={idTitulo} className={juntar(styles.titulo, c.title)}>{coluna.title}</span>
                    <span className={juntar(styles.contagem, c.count)} aria-hidden="true" data-cheia={cheia || undefined}>{contagem}</span>
                  </>
                )}
                {columnActions && !recolhida ? <span className={styles.acoes}>{columnActions(coluna)}</span> : null}
                {collapsible ? <button type="button" data-recolher="" className={styles.dobra} aria-expanded={!fechada} aria-label={(fechada ? textos.expand : textos.collapse)(coluna.title)} onClick={() => alternar(coluna.id)}><Dobra {...traco} size={16} /></button> : null}
              </header>
              {resumo ? (
                <div className={juntar(styles.resumo, c.summary)}>
                  <Leitura>{resumo.value}</Leitura>
                  {resumo.share === undefined ? null : <span className={styles.barra} aria-hidden="true"><i data-parte="" style={{ transform: `scaleX(${Math.min(1, Math.max(0, resumo.share || 0))})` }} /></span>}
                </div>
              ) : null}
              {recolhida ? null : (
                <>
                  <Lista
                    coluna={coluna.id} tituloId={proprio ? undefined : idTitulo} titulo={proprio ? coluna.title : undefined} ids={visiveis} porId={porId} textos={textos} instrucoes={instrucoes} renderItem={renderItem} getItemLabel={getItemLabel} classNames={classNames}
                    propostas={propostas} recusavel={Boolean(onSuggestionReject)} aoDecidir={aoDecidir} pendentes={pendentes} pego={aqui ? mao!.id : undefined} vaga={aqui && Boolean(mao!.pegada)} oculto={pousando && ids.includes(pousando.id) ? pousando.id : undefined}
                    esperando={esperando} aoApertar={aoApertar} aoAcionar={aoAcionar} aoTeclar={aoTeclar}
                  />
                  {vazia ? <div className={juntar(styles.vazia, c.empty)}>{typeof emptyMessage === "function" ? emptyMessage(coluna) : emptyMessage}</div> : null}
                  {onAddItem ? <button type="button" className={juntar(styles.adicionar, c.add)} aria-label={textos.addTo(coluna.title)} aria-disabled={cheia || undefined} onClick={() => { if (!cheia) onAddItem(coluna); }}><Plus {...traco} size={16} />{textos.add}</button> : null}
                  {renderColumnFooter ? <div className={juntar(styles.rodape, c.footer)}>{renderColumnFooter(coluna, seus)}</div> : null}
                </>
              )}
            </section>
          );
        })}
      </div>
      {vale ? (
        <div className={styles.faixa} data-faixa="">
          <div className={juntar(vidro.classe, styles.aviso, c.notice)} {...vidro.atributos}>
            <MarcaSituacao status={vale.de ? "success" : "error"} />
            <span>{vale.de ? textos.done(nome(vale.id), titulo(vale.para.column)) : textos.failed(nome(vale.id), titulo(lugarDe(salvo, vale.id)!.column))}</span>
            {vale.de ? <button type="button" className={styles.acao} aria-keyshortcuts="Control+Z Meta+Z" onClick={desfazer}>{textos.undo}</button>
              : aceita(vale.id, vale.para.column) ? <button type="button" className={styles.acao} onClick={() => irPara(vale.id, vale.para, { ...(vale.origem && { suggestion: vale.origem }), ...(vale.desfazia && { undo: true }) })}>{textos.retry}</button> : null}
            <button type="button" className={styles.dobra} aria-label={textos.close} onClick={fecharAviso}><X {...traco} size={16} /></button>
          </div>
        </div>
      ) : null}
      {appearance && mao && comBotao ? (
        <div className={styles.faixa} data-faixa="" data-destinos="">
          <div role="group" aria-label={textos.moveTo(nome(mao.id))} className={juntar(vidro.classe, styles.aviso, c.notice)} {...vidro.atributos}>
            <span aria-hidden="true">{textos.moveTo(nome(mao.id))}</span>
            {columns.filter(d => d.id !== lugarDe(salvo, mao.id)?.column && aceita(mao.id, d.id)).map(d => <button key={d.id} type="button" className={styles.acao} onClick={() => soltar(true, noFim(mao.id, d.id))}>{d.title}</button>)}
            <button type="button" className={styles.acao} data-leve="" onClick={() => soltar(false)}>{textos.cancel}</button>
          </div>
        </div>
      ) : null}
      <span id={instrucoes} hidden>{textos.instructions}</span>
      <span role="status" className={leitor.srOnly}>{anuncio || (loading ? textos.loading : "")}</span>
      {copia && itemDaCopia !== undefined && itemDaCopia !== null ? createPortal(
        <div ref={fantasma} className={juntar(styles.cartao, styles.copia, c.card)} aria-hidden="true" inert={inerte(true)} data-appearance={appearance} style={{ width: copia.width, height: copia.height || undefined, translate: `${ultimo.current.x - copia.dx}px ${ultimo.current.y - copia.dy}px` }}>
          <div className={styles.conteudo}>{renderItem(itemDaCopia)}</div><span className={styles.alca}><GripVertical {...traco} size={16} /></span>
          {propostaDaCopia ? <Sugestao nome={nome(copia.id)} {...propostaDaCopia} textos={textos} className={c.suggestion} recusavel={Boolean(onSuggestionReject)} /> : null}
        </div>, camada ?? document.body) : null}
      {comPonteiro ? createPortal(<div className={styles.cortina} aria-hidden="true" />, camada ?? document.body) : null}
    </div>
  );
}

/** Quadro de cartões que mudam de coluna arrastando, pelo teclado ou apertando. */
export const Kanban = forwardRef(QuadroDeCartoes) as unknown as <T>(props: KanbanProps<T> & RefAttributes<HTMLDivElement>) => ReactElement;
