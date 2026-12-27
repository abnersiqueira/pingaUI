import { defaultRangeExtractor, useVirtualizer, type Range } from "@tanstack/react-virtual";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useEvento } from "../ganchos/useEvento";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";

/** A esta distância do fim, ainda se está nele. */
const FOLGA = 48;
/** Uma seleção de texto maior que isto não segura as linhas do meio. */
const MAX_SELECAO = 300;

export interface ListaLongaOptions {
  /** Uma por linha. Deve continuar o mesmo array enquanto nenhuma linha entra, sai ou troca de lugar. */
  chaves: readonly string[];
  /** Em que posição está a chave. */
  lugar: (chave: string | undefined) => number | undefined;
  rolo: RefObject<HTMLDivElement | null>;
  estimar: (indice: number) => number;
  /** Monta todas as linhas. */
  inteira: boolean;
  /** Linhas que ficam montadas mesmo fora da vista. */
  manter: readonly string[];
  /** Espaço antes da primeira e depois da última. */
  inicio: number;
  fim: number;
  /** Quanto de cima e de baixo da área que rola fica embaixo de barras que flutuam. Já deve estar somado em `inicio` e `fim`. */
  cobre?: readonly [number, number];
  /** A cada rolagem, com a distância do começo. */
  aoRolar?: (topo: number) => void;
}

/**
 * Lista que cresce no fim: monta só o que se vê, segue o fim enquanto a pessoa está nele e nunca move o que ela lê.
 * Cada linha usa `medir` como ref, com `data-index` e `data-linha` (a chave). A linha com foco ou com seleção continua montada, e a impressão leva tudo.
 */
export function useListaLonga({ chaves, lugar, rolo, estimar, inteira, manter, inicio, fim, cobre: [alto, baixo] = [0, 0], aoRolar }: ListaLongaOptions) {
  const [seguindo, setSeguindo] = useState(true), cola = useRef(true);
  const [presas, setPresas] = useState<{ foco?: string; de?: string; ate?: string }>({});
  const [imprimindo, setImprimindo] = useState(false);
  const total = chaves.length, tudo = inteira || imprimindo;
  const noAlto = useRef(false), recuo = () => (noAlto.current ? alto + 12 : (alto - baixo) / 2);

  const v = useVirtualizer<HTMLDivElement, HTMLDivElement, string>({
    count: total, getScrollElement: () => rolo.current, estimateSize: estimar,
    getItemKey: useCallback((i: number) => chaves[i]!, [chaves]),
    rangeExtractor: useCallback((faixa: Range) => {
      if (tudo) return Array.from({ length: faixa.count }, (_, i) => i);
      const extras = [...manter, presas.foco, presas.de, presas.ate].flatMap(c => lugar(c) ?? []);
      const [de, ate] = [lugar(presas.de) ?? 0, lugar(presas.ate) ?? 0].sort((a, b) => a - b) as [number, number];
      if (presas.de && presas.ate && ate - de < MAX_SELECAO) for (let i = de; i < ate; i++) extras.push(i);
      const normais = defaultRangeExtractor(faixa);
      return extras.length ? [...new Set([...normais, ...extras])].sort((a, b) => a - b) : normais;
    }, [tudo, manter, presas, lugar]),
    overscan: 4, paddingStart: inicio, paddingEnd: fim, scrollPaddingStart: recuo(),
    initialOffset: () => chaves.reduce((soma, _, i) => soma + estimar(i), 0),
    // -1: nem no fim a lista segue, porque a pessoa rolou para cima.
    anchorTo: "end", followOnAppend: true, scrollEndThreshold: seguindo ? FOLGA : -1,
    // `top` em vez de `transform`: com ele, um menu `position: fixed` dentro da mensagem sairia do lugar.
    directDomUpdates: true, directDomUpdatesMode: "position",
  });

  // A regra é a do virtualizador, com a dobra no lugar certo: o que está embaixo da barra, ou no espaço antes da primeira, não está sendo lido. Quando muda de altura, a rolagem compensa.
  v.shouldAdjustScrollPositionOnItemSizeChange = item => {
    const topo = v.scrollOffset ?? 0, primeira = v["_measuringRemount"] || !v.itemSizeCache.has(item.key);
    return primeira ? item.start < topo + inicio : item.end <= topo + alto && v.scrollDirection !== "backward";
  };

  const mudarCola = (nova: boolean) => {
    if (cola.current === nova) return;
    cola.current = nova;
    // Direto na opção: o próximo token pode chegar antes de o React redesenhar.
    v.options.scrollEndThreshold = nova ? FOLGA : -1;
    if (!nova) v.cancelScroll();
    setSeguindo(nova);
  };
  const mudar = useEvento(mudarCola);
  const irAoFim = useEvento((suave = false) => {
    mudarCola(true);
    const perto = v.getDistanceFromEnd() < 3 * (rolo.current?.clientHeight ?? 0);
    v.scrollToEnd({ behavior: suave && perto && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
  });
  const irPara = useEvento((chave: string) => {
    const i = lugar(chave);
    if (i === undefined) return;
    mudarCola(false);
    // No meio do que se vê entre as barras. A que não cabe começa logo abaixo da de cima.
    noAlto.current = (medida(chave)?.altura ?? 0) > (v.scrollRect?.height ?? 0) - alto - baixo;
    v.options.scrollPaddingStart = recuo();
    v.scrollToIndex(i, { align: noAlto.current ? "start" : "center" });
  });

  /** Onde a linha está, montada ou não. */
  const medida = (chave: string) => {
    const tudoMede = v.getTotalSize(), m = v.measurementsCache[lugar(chave) ?? -1];
    return m && { meio: (m.start + m.size / 2) / tudoMede, altura: m.size };
  };
  // Uma barra que cresce não muda a caixa que rola, só o espaço de dentro.
  useIsoLayoutEffect(() => { if (cola.current) v.scrollToEnd(); }, [inicio, fim]);

  const rolou = useRef({ topo: 0, falta: 0 });
  const rolar = useEvento(() => {
    // Pela conta do virtualizador, que ouviu primeiro: ler a posição do elemento aqui obrigaria o navegador a refazer o layout.
    const topo = v.scrollOffset ?? 0, falta = v.getTotalSize() - (v.scrollRect?.height ?? 0) - topo, antes = rolou.current;
    rolou.current = { topo, falta };
    // O texto que chega também aumenta a distância: só conta como gesto se a rolagem subiu.
    if (cola.current && topo < antes.topo && falta > 4) mudarCola(false);
    else if (!cola.current && falta < antes.falta && falta <= FOLGA) mudarCola(true);
    aoRolar?.(topo);
  });

  useIsoLayoutEffect(() => {
    const el = rolo.current!;
    v.scrollToEnd();
    rolou.current = { topo: el.scrollTop, falta: 0 };
    // A roda solta na hora, antes de a página rolar.
    const rodar = (e: WheelEvent) => { if (e.deltaY < 0 && !e.ctrlKey && el.scrollTop > 0) mudar(false); };
    // A entrada de mensagem cresceu e a lista encolheu: o fim continua à vista.
    const medidor = new ResizeObserver(() => { if (cola.current) v.scrollToEnd(); });
    medidor.observe(el);
    el.addEventListener("scroll", rolar, { passive: true });
    el.addEventListener("wheel", rodar, { passive: true });
    return () => { medidor.disconnect(); el.removeEventListener("scroll", rolar); el.removeEventListener("wheel", rodar); };
  }, []);

  useEffect(() => {
    const linhaDe = (no: Node | null) => {
      const linha = (no instanceof Element ? no : no?.parentElement)?.closest<HTMLElement>("[data-linha]");
      return linha && rolo.current?.contains(linha) ? linha.dataset.linha : undefined;
    };
    const ver = () => {
      const s = document.getSelection(), ha = s && !s.isCollapsed;
      const novas = { foco: linhaDe(document.activeElement), de: ha ? linhaDe(s.anchorNode) : undefined, ate: ha ? linhaDe(s.focusNode) : undefined };
      setPresas(p => (p.foco === novas.foco && p.de === novas.de && p.ate === novas.ate ? p : novas));
    };
    const imprimir = (ligar: boolean) => () => flushSync(() => setImprimindo(ligar)), antes = imprimir(true), depois = imprimir(false);
    for (const tipo of ["selectionchange", "focusin", "focusout"]) document.addEventListener(tipo, ver);
    addEventListener("beforeprint", antes);
    addEventListener("afterprint", depois);
    return () => {
      for (const tipo of ["selectionchange", "focusin", "focusout"]) document.removeEventListener(tipo, ver);
      removeEventListener("beforeprint", antes);
      removeEventListener("afterprint", depois);
    };
  }, [rolo]);

  return {
    // Com todas, não espera a medida da caixa: no jsdom e fora da tela ela é zero.
    indices: tudo ? chaves.map((_, i) => i) : v.getVirtualIndexes(),
    medir: v.measureElement, caixa: v.containerRef, seguindo, irAoFim, irPara,
    /** Posição da rolagem, em px do começo da lista. */
    posicao: () => v.scrollOffset ?? 0,
    medida, rolando: v.isScrolling, conteudo: v.getTotalSize(),
  };
}
