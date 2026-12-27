"use client";

import { ArrowDown, Search } from "lucide-react";
import {
  forwardRef, useCallback, useDeferredValue, useEffect, useImperativeHandle, useMemo, useRef, useState,
  type CSSProperties, type ForwardedRef, type MouseEvent, type ReactElement, type Ref, type RefAttributes, type RefObject,
} from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { NaConversa } from "../../ia/naConversa";
import { useVoz, VozContexto } from "../../ia/voz";
import { useToday } from "../../lib/use-today";
import { juntar } from "../../pecas/aparencia";
import { semAcento } from "../../pecas/busca";
import { guardarDuploClique } from "../../pecas/duploClique";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import painel from "../../pecas/painel.module.css";
import toque from "../../pecas/toque.module.css";
import { useListaLonga } from "../../pecas/useListaLonga";
import { useVidro } from "../../pecas/vidro";
import { Button } from "../button/Button";
import { Busca } from "./Busca";
import { diaDe, emAndamento, falaDe, herdar, mudou, quando, textos, type Linhas } from "./linhas";
import { Acao, Dia, Mensagem, type Comum } from "./Mensagem";
import type { ConversationMessage, ConversationProps } from "./tipos";
import { agrupar, Momentos, Trilho, type Momento } from "./Trilho";
import { useMoldura } from "./useMoldura";
import styles from "./conversation.module.css";

/** Até aqui, todas as mensagens ficam na página, e o Ctrl+F do navegador acha qualquer uma. */
const TODAS = 100;
const JUNTAS = 5 * 60_000;

/** Objetos escritos direto no JSX mudam a cada render; aqui só mudam quando o conteúdo muda. */
function useEstavel<T extends object>(valor: T): T {
  const atual = useRef(valor), chaves = Object.keys(valor) as (keyof T)[];
  if (chaves.length !== Object.keys(atual.current).length || chaves.some(k => valor[k] !== atual.current[k])) atual.current = valor;
  return atual.current;
}

interface Salto { irAoFim: (suave?: boolean) => void; irPara: (chave: string) => void; irAoMomento: (item: Momento) => void }

interface ListaProps<M extends ConversationMessage> {
  messages: readonly M[];
  linhas: Linhas;
  c: Comum<M>;
  rolo: RefObject<HTMLDivElement | null>;
  salto: Ref<Salto>;
  achada: string | null;
  termo: string;
  achados: readonly string[];
  aoAchar: (chave: string) => void;
  momentos: readonly Momento[] | null;
  medidas: ReturnType<typeof useMoldura>["medidas"];
  /** Há conteúdo embaixo do cabeçalho? */
  cobrir: (coberto: boolean) => void;
  antigas: Pick<ConversationProps<M>, "hasOlder" | "loadingOlder" | "olderError" | "onLoadOlder">;
  estimateHeight?: (message: M) => number;
}

function Lista<M extends ConversationMessage>({ messages, linhas, c, rolo, salto, achada, termo, achados, aoAchar, momentos, medidas, cobrir, antigas, estimateHeight }: ListaProps<M>) {
  const { chaves, lugar, novas } = linhas, { t, classNames: cn } = c, total = chaves.length;
  const { hasOlder, loadingOlder, olderError, onLoadOlder } = antigas;
  const [editando, setEditando] = useState<readonly string[]>([]);
  const primeiroDia = diaDe(messages[0]!), mostraDia = primeiroDia !== c.hoje.getTime() && !Number.isNaN(primeiroDia), temTopo = hasOlder !== undefined;
  const pedida = useRef<string | null>(null);
  const pedir = useEvento((topo: number) => {
    if (!hasOlder || loadingOlder || olderError || pedida.current === chaves[0] || topo > (rolo.current?.clientHeight ?? 0)) return;
    pedida.current = chaves[0]!;
    onLoadOlder?.();
  });
  const { alto, baixo, livre } = medidas;
  const { indices, medir, caixa, seguindo, irAoFim, irPara, posicao, medida, rolando, conteudo } = useListaLonga({
    chaves, lugar, rolo, aoRolar: topo => { cobrir(topo > 12); pedir(topo); }, manter: editando, inteira: total <= TODAS, inicio: alto + 20 + (temTopo ? 48 : 0) + (mostraDia ? 40 : 0), fim: baixo + 12, cobre: [alto, baixo],
    estimar: i => estimateHeight?.(messages[i]!) ?? 76 + Math.ceil((messages[i]!.content.length + 1) / 64) * 24,
  });
  useIsoLayoutEffect(() => { cobrir(rolo.current!.scrollTop > 12); return () => cobrir(false); }, [cobrir, rolo]);

  const [apontada, setApontada] = useState<string | null>(null);
  useEffect(() => { if (apontada === null) return; const espera = setTimeout(() => setApontada(null), 1600); return () => clearTimeout(espera); }, [apontada]);
  const irAoMomento = useEvento((item: Momento) => {
    const m = messages[lugar(item.chave) ?? -1];
    if (!m) return;
    if (item.kind === "match") aoAchar(item.chave); else { setApontada(item.chave); c.falar(`${item.label}: ${falaDe(c.getText ? c.getText(m) : m.content, "")}`); }
    irPara(item.chave);
  });
  const quandoFoi = useEvento((chave: string) => { const m = messages[lugar(chave) ?? -1]; return m ? quando(m, c.hoje, t) : ""; });
  useImperativeHandle(salto, () => ({ irAoFim, irPara, irAoMomento }), [irAoFim, irPara, irAoMomento]);
  // As alturas se ajustam enquanto se rola e a cada token: as marcas só se mexem quando a rolagem para, ou quando a conversa cresce uns 5%.
  const marcas = useMemo(() => {
    if (!momentos || !livre || conteudo <= alto + livre + baixo + 1) return [];
    const itens = [...momentos, ...achados.map(chave => ({ id: `busca ${chave}`, chave, label: t.match, kind: "match" as const }))];
    return agrupar(itens.map(i => [lugar(i.chave)!, i] as const).sort((a, b) => a[0] - b[0]).map(([, i]) => i), livre, chave => medida(chave)?.meio ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [momentos, achados, linhas, livre, rolando, t, Math.round(Math.log2(conteudo) * 14)]);
  const meio = useRef<HTMLDivElement>(null), vidro = useVidro("thin");
  useGuardarFoco(meio, rolo);

  // A primeira da tela continua "primeira de uma sequência" quando as antigas entram: sem isso, ela perderia o nome e a leitura pularia.
  const primeiras = useRef(new Set<string>());
  primeiras.current.add(chaves[0]!);
  const comeca = (i: number) => {
    const m = messages[i]!, antes = messages[i - 1];
    return !antes || primeiras.current.has(chaves[i]!) || antes.role !== m.role || antes.author?.name !== m.author?.name || diaDe(antes) !== diaDe(m) || Number(new Date(m.createdAt)) - Number(new Date(antes.createdAt)) > JUNTAS;
  };

  // A última que a pessoa viu no fim: as novas contam a partir dela, por chave.
  const vista = useRef(chaves[total - 1]);
  useEffect(() => { if (seguindo) vista.current = chaves[total - 1]; });
  const naoVistas = seguindo ? 0 : total - 1 - (lugar(vista.current) ?? total - 1);
  const chegando = emAndamento(messages[total - 1]!);

  // Quem acabou de escrever quer ver a própria mensagem.
  const enviou = useEvento(() => [...novas].some(k => messages[lugar(k)!]?.role === c.ownRole));
  useIsoLayoutEffect(() => { if (enviou()) irAoFim(); }, [novas, enviou, irAoFim]);

  useEffect(() => { pedir(posicao()); }, [chaves, hasOlder, loadingOlder, pedir]);

  const aoEditar = useCallback((chave: string, ligar: boolean) => setEditando(e => (ligar ? [...e, chave] : e.filter(k => k !== chave))), []);

  return (
    <div ref={meio} className={styles.meio}>
      <div ref={rolo} className={juntar(styles.rolo, cn.list)} role="group" aria-label={t.messages} tabIndex={0}>
        <div className={styles.tudo}>
          <div className={styles.topo}>
            {temTopo ? (
              <div className={juntar(styles.antigas, cn.older)}>
                {olderError && !loadingOlder ? <span>{t.olderError}</span> : null}
                {hasOlder
                  ? <Button size="sm" variant="ghost" aria-disabled={loadingOlder || undefined} onClick={() => { if (!loadingOlder) onLoadOlder?.(); }}>{loadingOlder ? t.loadingOlder : olderError ? t.retry : t.loadOlder}</Button>
                  : <span>{t.start}</span>}
              </div>
            ) : null}
            {mostraDia ? <Dia dia={primeiroDia} c={c} /> : null}
          </div>
          <div ref={caixa} role="list" className={styles.lista}>
            {indices.map(i => {
              const m = messages[i], chave = chaves[i]!;
              if (!m) return null;
              const seguinte = messages[i + 1], dia = seguinte ? diaDe(seguinte) : NaN;
              return (
                <Mensagem
                  key={chave} m={m} chave={chave} indice={i} total={hasOlder ? -1 : total} comeca={comeca(i)} junta={Boolean(seguinte) && !comeca(i + 1)} proximoDia={seguinte && dia !== diaDe(m) && !Number.isNaN(dia) ? dia : null}
                  nova={novas.has(chave)} ultima={i === total - 1} achado={chave === achada ? termo : ""} apontada={chave === apontada} editando={editando.includes(chave)} aoEditar={aoEditar} medir={medir} c={c}
                />
              );
            })}
          </div>
        </div>
      </div>
      {marcas.length ? <Trilho marcas={marcas} altura={livre} ir={irAoMomento} quando={quandoFoi} t={t} classes={cn} /> : null}
      {seguindo ? null : (
        <button
          {...vidro.atributos} type="button" className={juntar(vidro.classe, toque.toque, styles.fim, cn.jump)} aria-label={naoVistas || chegando ? undefined : t.toEnd}
          onClick={(e: MouseEvent) => { guardarDuploClique(e.nativeEvent); irAoFim(true); }}
        >
          <ArrowDown {...traco} size={16} />{naoVistas ? t.newMessages(naoVistas) : chegando ? t.arriving : null}
        </button>
      )}
    </div>
  );
}

function ConversationBase<M extends ConversationMessage>({
  conversationId, messages, label = "Conversa", title, actions, composer, ownRole = "user",
  loading = false, error, onRetry, empty, hasOlder, loadingOlder, olderError, onLoadOlder,
  onEdit, onRegenerate, onContinue, onResend, onVersionChange, onFeedback, copyable = true, search, controls,
  moments,
  variant = "mixed", sides = {}, avatars = false, appearance = "panel", chrome = "floating", classNames = {}, labels = {},
  renderMessage, renderAvatar, renderActions, renderDay, getText, estimateHeight, className, style, ...props
}: ConversationProps<M>, ref: ForwardedRef<HTMLElement>) {
  const raiz = useRef<HTMLElement>(null), rolo = useRef<HTMLDivElement>(null), salto = useRef<Salto>(null);
  useImperativeHandle(ref, () => raiz.current!);
  const hoje = useToday(), rotulos = useEstavel(labels), cn = useEstavel(classNames), lados = useEstavel(sides);
  const t = useMemo(() => ({ ...textos, ...rotulos }), [rotulos]);
  const flutua = chrome === "floating", { cima, baixo, medidas } = useMoldura(flutua, Boolean(composer), rolo, Boolean(moments)), vidroAlto = useVidro("thin"), vidroBaixo = useVidro("thick");
  const cobrir = useCallback((coberto: boolean) => { cima.current?.toggleAttribute("data-livre", !coberto); }, [cima]);
  const total = messages.length, texto = getText ?? ((m: M) => m.content);

  // Quem é cada linha, de uma lista para a outra.
  const memoria = useRef<{ id: string; linhas: Linhas; carregando: boolean } | null>(null), trocando = useRef(false);
  const antes = memoria.current?.id === conversationId ? memoria.current : null;
  const linhas = antes && !mudou(antes.linhas, messages) ? antes.linhas : herdar(antes?.linhas ?? null, messages, Boolean(antes?.carregando) || trocando.current);
  memoria.current = { id: conversationId, linhas, carregando: loading };

  // A voz da conversa: um aviso por mensagem, e nada quando o histórico entra ou a pessoa rola.
  const { fala, dizer: falar } = useVoz();
  const correndo = useRef(new Set<string>()), ultimas = useRef<Linhas | null>(null);
  useEffect(() => {
    trocando.current = false;
    const andam = correndo.current, primeiraVez = !ultimas.current, chegaram = ultimas.current === linhas ? [] : [...linhas.novas];
    ultimas.current = linhas;
    const de = (chave: string) => messages[linhas.lugar(chave) ?? -1];
    const dizer = (m: M) => {
      const parou = { error: t.failed, cancelled: t.cancelled, interrupted: t.interrupted, truncated: t.truncated } as Record<string, string>;
      return parou[m.status ?? ""] ?? `${m.author?.name ?? t[m.role]}: ${falaDe(texto(m), t.ready)}`;
    };
    const falas: string[] = [], alheias = chegaram.filter(k => de(k) && de(k)!.role !== ownRole);
    for (const chave of [...andam]) {
      const m = de(chave);
      if (m && emAndamento(m)) continue;
      andam.delete(chave);
      if (m) falas.push(dizer(m));
    }
    const ultima = messages.at(-1), chaveUltima = linhas.chaves.at(-1);
    if (ultima && ultima.role !== ownRole && emAndamento(ultima) && !andam.has(chaveUltima!)) {
      andam.add(chaveUltima!);
      if (!primeiraVez) falas.push(t.responding);
    }
    const prontas = alheias.filter(k => !andam.has(k));
    if (prontas.length > 1) falas.push(t.newMessages(prontas.length));
    else if (prontas.length) falas.push(dizer(de(prontas[0]!)!));
    if (falas.length) falar(falas.join(" "));
    // Só as mensagens dizem algo: trocar um texto ou uma função não.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, linhas]);

  // Busca própria: com o histórico longo, o Ctrl+F só acha o que está montado.
  const [buscando, setBuscando] = useState(false), [termo, setTermo] = useState(""), [atual, setAtual] = useState<string | null>(null);
  const alvo = useDeferredValue(semAcento(termo.trim())), prontos = useRef(new WeakMap<M, string>());
  const achados = useMemo(() => {
    if (!buscando || !alvo) return [];
    return messages.flatMap((m, i) => {
      let pronto = prontos.current.get(m);
      if (pronto === undefined) prontos.current.set(m, pronto = semAcento(texto(m)));
      return pronto.includes(alvo) ? [linhas.chaves[i]!] : [];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscando, alvo, messages, linhas]);
  const posicaoAtual = atual === null ? -1 : achados.indexOf(atual), posicao = posicaoAtual < 0 ? achados.length - 1 : posicaoAtual, achada = achados[posicao] ?? null;
  useIsoLayoutEffect(() => { if (achada) salto.current?.irPara(achada); }, [achada]);
  useEffect(() => { if (buscando && alvo) falar(achados.length ? t.searchCount(posicao + 1, achados.length) : t.noResults); }, [buscando, alvo, posicao, achados.length, t, falar]);
  const botaoBusca = useRef<HTMLButtonElement>(null), devolver = useRef(false);
  const fecharBusca = () => { devolver.current = true; setBuscando(false); setTermo(""); setAtual(null); };
  useIsoLayoutEffect(() => { if (!buscando && devolver.current) { devolver.current = false; (botaoBusca.current ?? rolo.current)?.focus({ preventScroll: true }); } }, [buscando]);

  useGuardarFoco(raiz, rolo);
  useImperativeHandle(controls, () => ({
    scrollToEnd: () => salto.current?.irAoFim(true),
    scrollToMessage: id => { const { ids, chaves } = memoria.current!.linhas, i = ids.indexOf(id); if (i >= 0) salto.current?.irPara(chaves[i]!); },
    openSearch: () => setBuscando(true),
    focus: () => (baixo.current?.querySelector<HTMLElement>('textarea:not(:disabled), input:not(:disabled, [type="file"], [type="hidden"], [type="checkbox"], [type="radio"]), [contenteditable="true"]') ?? rolo.current)?.focus({ preventScroll: true }),
  }), [baixo]);

  const momentos = useMemo<Momento[] | null>(() => {
    if (!moments) return null;
    const onde = new Map(linhas.ids.map((id, i) => [id, i]));
    return moments.flatMap(({ messageId, ...m }) => { const i = onde.get(messageId); return i === undefined ? [] : [{ ...m, i, chave: linhas.chaves[i]! }]; }).sort((a, b) => a.i - b.i);
  }, [moments, linhas]);

  const editar = useEvento((id: string, novo: string) => onEdit?.(id, novo)), refazer = useEvento((id: string) => onRegenerate?.(id)), continuar = useEvento((id: string) => onContinue?.(id));
  const reenviar = useEvento((id: string) => onResend?.(id)), avaliar = useEvento((id: string, valor: "up" | "down") => onFeedback?.(id, valor));
  // As mensagens do outro caminho não são novidade: a pessoa pediu para vê-las.
  const versao = useEvento((id: string, i: number) => { trocando.current = true; onVersionChange?.(id, i); });
  const pode = useEstavel({ editar: !!onEdit, refazer: !!onRegenerate, continuar: !!onContinue, reenviar: !!onResend, versao: !!onVersionChange, avaliar: !!onFeedback });
  const comum = useMemo<Comum<M> | null>(() => hoje ? {
    t, classNames: cn, variant, ownRole, sides: lados, avatars: avatars || !!renderAvatar, copyable, hoje,
    renderMessage, renderAvatar, renderActions, renderDay, getText, pode, editar, refazer, continuar, reenviar, versao, avaliar, falar,
  } : null, [t, cn, variant, ownRole, lados, avatars, copyable, hoje, renderMessage, renderAvatar, renderActions, renderDay, getText, pode, editar, refazer, continuar, reenviar, versao, avaliar, falar]);

  const temBusca = search ?? total > TODAS;
  const repetir = onRetry ? <Button size="sm" variant="secondary" onClick={onRetry}>{t.retry}</Button> : null;
  const temTitulo = Boolean(title || actions || temBusca || buscando), temMomentos = Boolean(momentos?.length && total && comum);
  const px = { "--_alto": `${medidas.alto}px`, "--_baixo": `${medidas.baixo}px`, "--_rolagem": `${medidas.rolagem}px`, "--_livre": `${medidas.livre}px` };
  return (
    <section
      ref={raiz} aria-label={label} aria-busy={loading || undefined} {...props} style={{ ...px, ...style } as CSSProperties}
      className={juntar(painel.painel, styles.conversa, className)} data-appearance={appearance} data-variant={variant} data-chrome={chrome}
    >
      <div ref={cima} {...(flutua ? vidroAlto.atributos : null)} className={juntar(flutua && vidroAlto.barra, styles.alto)} data-livre="">
        {temTitulo || temMomentos ? (
          <header className={juntar(styles.cabeca, cn.header)} data-touch={temTitulo ? undefined : ""}>
            {buscando ? <Busca termo={termo} mudar={novo => { setTermo(novo); setAtual(null); }} posicao={posicao} total={achados.length} ir={i => setAtual(achados[i]!)} fechar={fecharBusca} t={t} /> : (
              <>
                <div className={styles.titulo}>{title}</div>
                {actions}
                {temMomentos ? <Momentos itens={momentos!} ir={item => salto.current?.irAoMomento(item)} quando={chave => { const m = messages[linhas.lugar(chave) ?? -1]; return m ? quando(m, hoje!, t) : ""; }} t={t} classes={cn} /> : null}
                {temBusca ? <Acao ref={botaoBusca} nome={t.search} Icone={Search} onClick={() => setBuscando(true)} /> : null}
              </>
            )}
          </header>
        ) : null}
        {error && total ? <div role="alert" className={juntar(styles.falha, cn.notice)}><span>{t.refreshError}</span>{repetir}</div> : null}
      </div>
      <VozContexto.Provider value={falar}>
        {total && comum ? (
          <Lista
            key={conversationId} messages={messages} linhas={linhas} c={comum} rolo={rolo} salto={salto} achada={achada} termo={alvo} estimateHeight={estimateHeight}
            achados={achados} aoAchar={setAtual} momentos={momentos} medidas={medidas} cobrir={cobrir} antigas={{ hasOlder, loadingOlder, olderError, onLoadOlder }}
          />
        ) : (
          <div ref={rolo} className={styles.vazio} tabIndex={-1}>
            {loading || total ? <><span className={leitor.srOnly}>{t.loading}</span><div className={styles.esqueleto} aria-hidden="true"><i /><i /><i /><i /></div></>
              : error ? <div role="alert" className={juntar(styles.parada, cn.notice)}><p>{t.loadError}</p>{repetir}</div>
              : empty ?? <p>{t.empty}</p>}
          </div>
        )}
        {composer ? (
          <NaConversa.Provider value={flutua}>
            <div ref={baixo} className={juntar(styles.entrada, cn.composer)}>
              <div {...(flutua ? vidroBaixo.atributos : null)} className={juntar(flutua && vidroBaixo.barra, styles.moldura)}>{composer}</div>
            </div>
          </NaConversa.Provider>
        ) : null}
      </VozContexto.Provider>
      <div role="status" className={leitor.srOnly}>{fala}</div>
    </section>
  );
}

/** Conversa com IA e pessoas: segue o fim, respeita quem lê e aguenta milhares de mensagens. */
export const Conversation = forwardRef(ConversationBase) as <M extends ConversationMessage = ConversationMessage>(props: ConversationProps<M> & RefAttributes<HTMLElement>) => ReactElement | null;
