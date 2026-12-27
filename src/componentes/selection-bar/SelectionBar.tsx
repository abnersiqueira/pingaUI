"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronUp, X } from "lucide-react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { useAction } from "../../ganchos/useAction";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { inerte } from "../../lib/inerte";
import { juntar } from "../../pecas/aparencia";
import { mensagemDaFalha } from "../../pecas/falha";
import leitor from "../../pecas/so-leitor.module.css";
import camada from "../../pecas/camada.module.css";
import { traco } from "../../pecas/icone";
import { Linha, nasce } from "../../pecas/menu";
import menu from "../../pecas/menu.module.css";
import { Moldura } from "../../pecas/Moldura";
import { Numero } from "../../pecas/Numero";
import { aoParar } from "../../pecas/ritmo";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import { Button } from "../button/Button";
import { matchesShortcut, usePlatform } from "../shortcut-recorder/modelo";
import { Tooltip } from "../tooltip/tooltip";
import { Contagem } from "./Contagem";
import styles from "./selection-bar.module.css";
import { numero, padrao, type SelectionBarLabels } from "./textos";
import type { SelectionBarAction, SelectionBarItem, SelectionBarProps, SelectionBarResult } from "./tipos";
import { useCaber } from "./useCaber";
import { usePe } from "./usePe";
import { usePrevia } from "./usePrevia";

export type { SelectionBarLabels };
export type { SelectionBarAction, SelectionBarContext, SelectionBarItem, SelectionBarPart, SelectionBarProps, SelectionBarResult } from "./tipos";

/** O que a barra mostra. O andamento não é uma fase: ele acontece no botão, com o resto parado. */
type Fase =
  | { tipo: "selecao" }
  | { tipo: "confirmar"; acao: string }
  | { tipo: "feito"; texto: string; desfazer?: () => unknown }
  | { tipo: "parcial"; texto: string; desfazer?: () => unknown; repetir: () => void; itens?: readonly SelectionBarItem[]; falhas: number }
  | { tipo: "erro"; texto: string; repetir: () => void };
const selecao: Fase = { tipo: "selecao" };
/** Quanto a conclusão fica à vista quando não há o que desfazer. */
const LEITURA = 4000;
const VOZ = 700;
const digitavel = "input:not([type=checkbox], [type=radio]), textarea, select, [contenteditable]";

/** A barra que aparece quando há itens na seleção: quantos são, quais são, o que dá para fazer com eles e o que aconteceu. */
export const SelectionBar = forwardRef<HTMLDivElement, SelectionBarProps>(function SelectionBar({
  count, noun, actions, onClear, total, onSelectAll, items, onRemoveItem, renderItems, container, position = "sticky", shortcut = "F6", labels, classNames: c = {}, className, ...props
}, ref) {
  const t = { ...padrao, ...labels }, vidro = useVidro(), lugar = useCamada(), plataforma = usePlatform();
  // "mod" é Command no Mac e Ctrl nos outros: o leitor de tela precisa do nome de verdade.
  const atalho = shortcut?.replace(/\bmod\b/i, plataforma === "mac" ? "Meta" : "Control");
  const trilho = useRef<HTMLDivElement>(null), barra = useRef<HTMLDivElement>(null), copia = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => trilho.current!);

  const [fase, setFase] = useState<Fase>(selecao), [visto, setVisto] = useState(count), [dispensada, setDispensada] = useState(false);
  // Marcar mais um é começar de novo, e o resultado anterior sai. Diminuir não: é o sistema tirando da seleção o que acabou de resolver.
  if (visto !== count) { setVisto(count); if (count > visto) { setDispensada(false); if (fase.tipo !== "confirmar") setFase(selecao); } }
  const acaoDe = (id: string) => actions.find(a => a.id === id);
  if (fase.tipo === "confirmar" && (!count || !acaoDe(fase.acao))) setFase(selecao);

  const atual = useRef<{ fazer: () => unknown; depois: (volta: unknown) => void; nome: string } | null>(null), volta = useRef<unknown>(undefined);
  const envio = useAction({ resetAfterMs: 0, onAction: async () => { volta.current = await atual.current!.fazer(); } });
  const [quem, setQuem] = useState("");
  const travado = envio.status === "pending", resultado = fase.tipo !== "selecao" && fase.tipo !== "confirmar";
  const aberta = envio.status !== "idle" || count > 0 || (resultado && !dispensada);
  const [montada, setMontada] = useState(aberta);
  if (aberta && !montada) setMontada(true);
  // Na saída, a contagem continua a que estava.
  const [mostrada, setMostrada] = useState(count);
  if (count && mostrada !== count) setMostrada(count);
  const forma = (n: number, par?: readonly [string, string]) => par?.[n === 1 ? 0 : 1], nome = (n: number) => forma(n, noun)!;

  const voz = useRef(0), primeira = useRef(true);
  const [fala, setFala] = useState(""), [alarme, setAlarme] = useState("");
  const caixa = useCallback(() => container?.current ?? trilho.current?.parentElement, [container]);

  const mudou = useRef(0), toque = useRef(0), peloTeclado = useRef(false);
  useIsoLayoutEffect(() => { mudou.current = performance.now(); }, [aberta, fase.tipo]);
  useEffect(() => {
    const fim = new AbortController(), ouvinte = { capture: true, signal: fim.signal };
    addEventListener("pointerdown", () => { peloTeclado.current = false; }, ouvinte);
    addEventListener("keydown", () => { peloTeclado.current = true; }, ouvinte);
    // Um clique no mesmo ponto, logo depois da troca, não era para o botão que nasceu ali. detail 0 é o teclado.
    addEventListener("click", e => {
      const x = e.detail && e.clientX;
      if (x && toque.current && barra.current?.contains(e.target as Node) && performance.now() - mudou.current < 600 && Math.abs(x - toque.current) < 16) e.stopPropagation();
      else toque.current = x;
    }, ouvinte);
    return () => fim.abort();
  }, []);

  const executar = (chave: string, fazer: () => unknown, depois: (volta: unknown) => void, nomeDaAcao: string) => {
    if (travado) return;
    atual.current = { fazer, depois, nome: nomeDaAcao };
    setQuem(chave);
    setAlarme("");
    envio.run();
  };
  const mostrar = (nova: Extract<Fase, { texto: string }>) => { setFase(nova); setDispensada(false); (nova.tipo === "feito" ? setFala : setAlarme)(nova.texto); };
  const desfazer = (fazer: () => unknown) => executar("desfazer", fazer, () => { clearTimeout(voz.current); setFase(selecao); setFala(t.undone); }, t.undo);
  const agir = (a: SelectionBarAction, repetidos?: readonly string[]) => {
    const conhecidos = items?.length === count ? items.map(i => i.id) : undefined, ids = repetidos ?? a.affects ?? conhecidos;
    const n = ids?.length ?? count, nomes = items;
    let conta = Boolean(a.done);
    executar(repetidos ? "repetir" : a.id, () => {
      const r = a.onAction({ ids: ids && [...ids], retry: Boolean(repetidos) });
      conta ||= typeof r === "object";
      return r;
    }, r => {
      const { failed, undo, message } = Object(r) as SelectionBarResult;
      const falhas = Array.isArray(failed) ? failed as string[] : [], certos = n - falhas.length, feito = forma(certos, a.done), volta = certos ? undo ?? a.undo : undefined;
      if (falhas.length) {
        mostrar({ tipo: "parcial", texto: message ?? t.partial(certos, falhas.length, feito), desfazer: volta, falhas: falhas.length, itens: nomes?.filter(i => falhas.includes(i.id)), repetir: () => agir(a, falhas) });
      } else if (conta) {
        mostrar({ tipo: "feito", texto: message ?? t.done(numero(n), nome(n), feito), desfazer: volta });
      } else setFase(selecao);
    }, a.label);
  };
  const pedir = (a: SelectionBarAction) => {
    if (travado || a.affects?.length === 0) return;
    if (a.confirm) setFase({ tipo: "confirmar", acao: a.id }); else agir(a);
  };
  // A troca de fase espera o andamento ser visto, e sai na mesma pintura em que ele acaba.
  useIsoLayoutEffect(() => {
    const feito = atual.current;
    if (!feito || travado || envio.status === "idle") return;
    atual.current = null;
    if (envio.status === "success") feito.depois(volta.current);
    else {
      mostrar({ tipo: "erro", texto: mensagemDaFalha(envio.error, t.error(feito.nome)), repetir: () => executar("repetir", feito.fazer, feito.depois, feito.nome) });
    }
    envio.reset();
  }, [envio.status]);
  useEffect(() => { if (envio.busy) setFala(t.running); }, [envio.busy, t.running]);

  const falar = useEvento(() => {
    if (resultado || travado) return;
    if (!count) { if (!primeira.current) setFala(t.cleared); primeira.current = true; return; }
    setFala(t.announce(numero(count), nome(count)) + (primeira.current && shortcut ? `. ${t.hint(atalho!.replace("Meta", "Command").replaceAll("+", " "))}` : ""));
    primeira.current = false;
  });
  useEffect(() => { voz.current = window.setTimeout(falar, VOZ); return () => clearTimeout(voz.current); }, [count, falar]);

  // O foco: de onde saiu da lista, para onde volta.
  const naLista = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!montada) return;
    const ouvir = (alvo: Element | null) => { if (alvo instanceof HTMLElement && caixa()?.contains(alvo) && !trilho.current!.contains(alvo)) naLista.current = alvo; };
    const entrar = (e: FocusEvent) => ouvir(e.target as Element);
    ouvir(document.activeElement);
    document.addEventListener("focusin", entrar);
    return () => document.removeEventListener("focusin", entrar);
  }, [montada, caixa]);
  const voltarALista = () => {
    const area = caixa(), antes = naLista.current;
    if (!area) return;
    const alvo = antes?.isConnected && area.contains(antes) && !antes.closest("[inert]") ? antes : [...area.querySelectorAll<HTMLElement>('[tabindex="0"]')].find(el => !trilho.current!.contains(el));
    alvo?.focus();
    if (alvo && document.activeElement === alvo) return;
    if (area.tabIndex < 0) area.tabIndex = -1;
    area.focus({ preventScroll: true });
  };
  const comFoco = () => Boolean(barra.current?.contains(document.activeElement));
  const dispensar = () => { if (travado) return; if (count) setFase(selecao); else setDispensada(true); };

  useIsoLayoutEffect(() => {
    if (aberta || !montada) return;
    if (comFoco()) voltarALista();
    return aoParar(barra.current, () => { setMontada(false); setFase(selecao); setDispensada(false); });
  }, [aberta, montada]);
  const anterior = useRef<Fase>(fase);
  useIsoLayoutEffect(() => {
    const de = anterior.current;
    anterior.current = fase;
    if (de.tipo === fase.tipo || !comFoco() && document.activeElement !== document.body) return;
    const achar = (seletor: string) => barra.current?.querySelector<HTMLElement>(seletor);
    if (fase.tipo === "confirmar") achar("[data-cancelar]")?.focus({ preventScroll: true });
    else if (de.tipo === "confirmar" && fase.tipo === "selecao" && aberta) (achar(`[data-acao="${CSS.escape(de.acao)}"]`) ?? achar("[data-mais]"))?.focus({ preventScroll: true });
  }, [fase]);
  useGuardarFoco(barra);

  const teclar = useEvento((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.isComposing) return;
    const foco = document.activeElement, dentro = comFoco(), lista = !dentro && Boolean(caixa()?.contains(foco));
    if (shortcut && matchesShortcut(e, shortcut, plataforma)) {
      if (!dentro && !lista && foco !== document.body) return;
      e.preventDefault();
      if (dentro) voltarALista(); else (barra.current?.querySelector<HTMLElement>("[data-acao], [data-mais], [data-face] button") ?? barra.current)?.focus();
    } else if (e.key === "Escape" && !travado && (dentro || (lista && !foco!.matches(digitavel)))) {
      e.preventDefault();
      if (fase.tipo === "selecao") onClear(); else dispensar();
    }
  });
  useEffect(() => {
    if (!aberta) return;
    // Na subida e na janela: quem está aberto por cima ouve antes e fica com a tecla.
    addEventListener("keydown", teclar);
    return () => removeEventListener("keydown", teclar);
  }, [aberta, teclar]);

  const some = fase.tipo === "feito" && !fase.desfazer && !dispensada;
  const sumir = useEvento(dispensar);
  useEffect(() => {
    if (!some) return;
    let id = 0;
    const esperar = (ms: number) => { id = window.setTimeout(() => { const no = barra.current!; if (no.matches(":hover") || (comFoco() && document.activeElement !== no)) esperar(1000); else sumir(); }, ms); };
    esperar(LEITURA);
    return () => clearTimeout(id);
  }, [some, sumir]);

  usePe(trilho, barra, container, aberta, peloTeclado);

  const comuns = actions.filter(a => a.tone !== "danger"), perigos = actions.filter(a => a.tone === "danger"), principal = actions.find(a => a.tone === "primary");
  const temTodos = Boolean(onSelectAll && total !== undefined && total > mostrada);
  // Lugar para três casas, ou para as do total: de 9 para 10 e de 99 para 100, nada anda.
  const zeros = "0".repeat(Math.max(3, String(Math.max(mostrada, total ?? 0)).length));
  const casas = (reserva: string, texto: ReactNode) => <span className={styles.casas}><span aria-hidden="true">{reserva}</span><span>{texto}</span></span>;
  const alcance = (a: SelectionBarAction) => (a.affects?.length && a.affects.length < mostrada ? `${a.label} ${numero(a.affects.length)}` : a.label);
  const escrito = (a: SelectionBarAction) => (a.affects ? casas(`${a.label} ${zeros}`, alcance(a)) : a.label);
  const motivo = (a: SelectionBarAction) => {
    const fora = a.affects ? mostrada - a.affects.length : 0;
    return fora > 0 ? t.excluded(fora, forma(fora, a.done), typeof a.reason === "function" ? a.reason(fora) : a.reason) : "";
  };
  const chave = [montada, fase.tipo, temTodos && total, zeros, !(items || renderItems), actions.map(a => [a.id, a.label, !a.affects, a.tone, !a.icon]), noun].join();
  const cabem = useCaber(trilho, copia, montada && fase.tipo === "selecao", chave) ?? { comuns: 4, perigos: 0, todos: temTodos };
  const resto = [...comuns.slice(cabem.comuns), ...perigos.slice(cabem.perigos)], todosNoMenu = temTodos && !cabem.todos, temMenu = resto.length > 0 || todosNoMenu;

  const [olhada, setOlhada] = useState<string | null>(null), acaoOlhada = olhada && fase.tipo === "selecao" ? acaoDe(olhada) : undefined;
  const escolhidos = useRef<readonly string[] | undefined>(undefined);
  useIsoLayoutEffect(() => { escolhidos.current = items?.map(i => i.id); });
  usePrevia(caixa, acaoOlhada && motivo(acaoOlhada) && aberta ? acaoOlhada.affects : undefined, escolhidos);
  const olhar = (id: string) => ({ onPointerEnter: () => setOlhada(id), onPointerLeave: () => setOlhada(null), onFocus: () => setOlhada(id), onBlur: () => setOlhada(null) });

  const espera = { "aria-disabled": travado || undefined }, classeBotao = juntar(styles.botao, c.action), rodando = (id: string) => envio.busy && quem === id;
  const giro = <MarcaSituacao status="running" size={16} className={styles.giro} />;
  const variante = (a: SelectionBarAction) => (a === principal ? "primary" : "ghost");
  const todos = () => executar("todos", () => onSelectAll!(), () => {}, t.selectAll(numero(total!)));
  const temIcone = resto.some(a => a.icon);
  const mostrarAcao = (a: SelectionBarAction) => {
    const nota = motivo(a);
    return (
      <Tooltip key={a.id} content={nota} disabled={!nota}>
        <Button variant={variante(a)} className={classeBotao} data-tone={a.tone} data-acao={a.id} {...olhar(a.id)} onClick={() => pedir(a)} aria-disabled={travado || a.affects?.length === 0 || undefined} aria-busy={rodando(a.id) || undefined}>{rodando(a.id) ? giro : a.icon}{escrito(a)}</Button>
      </Tooltip>
    );
  };
  const risco = <span className={styles.risco} data-m="risco" aria-hidden="true" />;
  const nomeDoMenu = cabem.comuns || cabem.perigos ? t.more : t.actions;

  /** A ação escolhida no menu espera ele fechar: assim o foco não disputa lugar com a pergunta. */
  const doMenu = useRef<(() => void) | null>(null);
  const segurar = (e: { preventDefault: () => void }) => { if (travado) e.preventDefault(); }, menuRodando = resto.some(a => rodando(a.id));
  const menuDoResto = temMenu ? (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button variant="ghost" className={classeBotao} data-mais="" {...espera} onPointerDown={segurar} onKeyDown={segurar} aria-busy={menuRodando || undefined}>
          {nomeDoMenu}{menuRodando ? giro : <ChevronUp size={14} {...traco} />}
        </Button>
      </Menu.Trigger>
      <DentroDoVidro>
        <Menu.Portal container={lugar}>
          <Menu.Content className={juntar(vidro.classe, nasce, menu.menu)} {...vidro.atributos} side="top" align="end" sideOffset={12} collisionPadding={12} loop onCloseAutoFocus={() => { const fazer = doMenu.current; doMenu.current = null; if (fazer) setTimeout(fazer); }}>
            {todosNoMenu ? <><Menu.Item className={menu.item} onSelect={() => { doMenu.current = todos; }}><Linha reserva={temIcone}>{t.selectAll(numero(total!))}</Linha></Menu.Item>{resto.length ? <Menu.Separator className={menu.separator} /> : null}</> : null}
            {resto.map((a, i) => [
              i && a.tone === "danger" && resto[i - 1]!.tone !== "danger" ? <Menu.Separator key={`r${a.id}`} className={menu.separator} /> : null,
              <Menu.Item key={a.id} className={menu.item} data-tone={a.tone === "danger" ? "danger" : undefined} disabled={a.affects?.length === 0} {...olhar(a.id)} onSelect={() => { doMenu.current = () => pedir(a); }}>
                <Linha icon={a.icon} reserva={temIcone}>{alcance(a)}{motivo(a) ? <small className={styles.motivo}>{motivo(a)}</small> : null}</Linha>
              </Menu.Item>,
            ])}
          </Menu.Content>
        </Menu.Portal>
      </DentroDoVidro>
    </Menu.Root>
  ) : null;

  const contado = numero(mostrada), frase = t.count(contado, nome(mostrada)), onde = frase.indexOf(contado);
  const reserva = t.count(zeros, noun[1]);
  const contagem = casas(reserva, onde < 0 ? frase : <>{frase.slice(0, onde)}<Numero texto={contado} valor={mostrada} />{frase.slice(onde + contado.length)}</>);
  const xis = (rotulo: string, fazer: () => void, classe?: string) => <Button iconOnly variant="ghost" className={juntar(styles.botao, styles.x, classe)} aria-label={rotulo} title={rotulo} {...espera} onClick={() => { if (!travado) fazer(); }}><X size={16} {...traco} /></Button>;
  const botaoLimpar = xis(t.clear, onClear, c.clear);
  const botaoDe = (chave: string, texto: string, fazer: () => void, extra: object = { className: styles.botao, "data-forte": "" }) => <Button variant="ghost" {...extra} {...espera} aria-busy={rodando(chave) || undefined} onClick={() => { if (!travado) fazer(); }}>{rodando(chave) ? giro : null}{texto}</Button>;

  const rostoDaFase = () => {
    if (fase.tipo === "selecao") return (
      <>
        {botaoLimpar}
        <Contagem itens={items} desenhar={renderItems} total={mostrada} aoTirar={travado ? undefined : onRemoveItem} nome={frase} titulo={t.items} className={c.count} classePainel={c.panel} textos={t}>{contagem}</Contagem>
        {temTodos && cabem.todos ? botaoDe("todos", t.selectAll(numero(total!)), todos, { className: classeBotao, "data-leve": "" }) : null}
        {actions.length || temMenu ? risco : null}
        {comuns.slice(0, cabem.comuns).map(mostrarAcao)}
        {menuDoResto}
        {cabem.perigos && (cabem.comuns || temMenu) ? risco : null}
        {perigos.slice(0, cabem.perigos).map(mostrarAcao)}
      </>
    );
    if (fase.tipo === "confirmar") {
      const a = acaoDe(fase.acao)!, n = a.affects?.length ?? mostrada;
      return (
        <>
          <span className={styles.texto}>{typeof a.confirm === "string" ? a.confirm : typeof a.confirm === "function" ? a.confirm(n) : t.confirm(a.label, numero(n), nome(n))}</span>
          {botaoDe("", t.cancel, dispensar, { className: styles.botao, "data-cancelar": "" })}
          {botaoDe(a.id, a.label, () => agir(a), { className: classeBotao, variant: a.tone === "danger" ? "danger-solid" : "primary" })}
        </>
      );
    }
    return (
      <>
        <MarcaSituacao status={fase.tipo === "feito" ? "success" : "error"} className={styles.marca} />
        {fase.tipo === "parcial" && fase.itens?.length
          ? <Contagem itens={fase.itens} total={fase.falhas} nome={fase.texto} titulo={t.failedItems} className={styles.texto} classePainel={c.panel} textos={t}><span>{fase.texto}</span></Contagem>
          : <span className={styles.texto}>{fase.texto}</span>}
        {fase.tipo === "feito" ? null : botaoDe("repetir", fase.tipo === "parcial" ? `${t.retry} (${numero(fase.falhas)})` : t.retry, fase.repetir)}
        {fase.tipo !== "erro" && fase.desfazer ? botaoDe("desfazer", t.undo, () => desfazer(fase.desfazer!)) : null}
        {xis(t.close, dispensar)}
      </>
    );
  };

  return (
    <>
      {position === "fixed" && aberta ? <div data-reserva="" aria-hidden="true" /> : null}
      <div {...props} ref={trilho} className={juntar(styles.trilho, className)} data-position={position} data-sobre={container && position === "sticky" ? "" : undefined} data-vazia={montada ? undefined : ""}>
        {montada ? (
          <>
            {/* A cópia que diz quanto cada parte mede. Fora da vista, do foco e do leitor de tela. */}
            <div className={styles.medidas} aria-hidden="true" inert={inerte(true)}>
              <div ref={copia} className={styles.linha}>
                <span data-m="fixo" className={styles.linha}>{botaoLimpar}<span className={styles.conta}>{casas(reserva, null)}{items || renderItems ? <ChevronUp size={14} {...traco} /> : null}</span><i className={styles.borda} /></span>
                {temTodos ? <Button variant="ghost" className={classeBotao} data-m="todos">{t.selectAll(numero(total!))}</Button> : null}
                {[...comuns, ...perigos].map(a => <Button key={a.id} variant={variante(a)} className={classeBotao} data-m={a.tone === "danger" ? "perigo" : "comum"}>{a.icon}{escrito(a)}</Button>)}
                {[t.more, t.actions].map((texto, i) => <Button key={i} variant="ghost" className={classeBotao} data-m={i ? "acoes" : "mais"}>{texto}<ChevronUp size={14} {...traco} /></Button>)}
                {risco}
              </div>
            </div>
            <Moldura node={barra} texto={fase.tipo}>
              <div
                ref={barra} role="region" aria-label={t.region} aria-keyshortcuts={atalho} tabIndex={-1} className={juntar(vidro.barra, camada.espera, styles.barra, c.bar)} {...vidro.atributos}
                data-state={aberta ? "open" : "closed"} data-status={travado ? "pending" : fase.tipo} inert={inerte(!aberta)}
              >
                <div key={fase.tipo} className={juntar(styles.linha, styles.face)} data-face={fase.tipo === "selecao" ? undefined : ""}>{rostoDaFase()}</div>
              </div>
            </Moldura>
          </>
        ) : null}
        <span role="status" className={leitor.srOnly}>{fala}</span>
        <span role="alert" className={leitor.srOnly}>{alarme}</span>
      </div>
    </>
  );
});
