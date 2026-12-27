"use client";

import { ChevronUp } from "lucide-react";
import { forwardRef, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type FocusEvent, type MouseEvent } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useVoz } from "../../ia/voz";
import { inerte } from "../../lib/inerte";
import { Ancorado } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { aoParar } from "../../pecas/ritmo";
import { useVidro } from "../../pecas/vidro";
import { Linha, type Pedido } from "./Linha";
import leitor from "../../pecas/so-leitor.module.css";
import css from "./task-activity.module.css";
import { Marca } from "./Marca";
import { Movimento } from "./Movimento";
import { padrao, type TaskActivityEvent, type TaskActivityLabels } from "./textos";
import type { TaskActivityProps, TaskActivityStatus, TaskActivityItem } from "./tipos";
import { useLugar } from "./useLugar";

export type { TaskActivityEvent, TaskActivityLabels };
export type { TaskActivityPart, TaskActivityProps, TaskActivityStatus, TaskActivityItem } from "./tipos";

/** Quanto uma conclusão fica à vista. */
const LEITURA = 4000, PASSO = 250;
/** Novidades quase juntas viram uma fala só. */
const VOZ = 600;
/** Por este tempo, o clique ainda era para o que estava ali antes. */
const TROCA = 600;
/** No toque, que não tem ponteiro para andar, quanto tempo a tarefa que subiu fica a salvo do mesmo ponto. */
const MESMO_PONTO = 1500, ANDOU = 8;
/** O que a pílula mostra primeiro. */
const urgencia: readonly TaskActivityStatus[] = ["failed", "partial", "offline", "running", "cancelling", "queued", "done"];
/** Situações com os mesmos botões. */
const oferta = (s: TaskActivityStatus) => (s === "failed" || s === "partial" ? "repetir" : s === "done" ? "sair" : "cancelar");
const nenhuma: ReadonlySet<string> = new Set();
let chegada = 0;

/** A ordem é a de chegada, com a mais nova em cima, e não muda mais: a lista cresce para cima, e quem já estava fica no lugar. */
function ordenar(tarefas: readonly TaskActivityItem[], vez: Map<string, number>) {
  for (const t of [...tarefas].reverse()) if (!vez.has(t.id)) vez.set(t.id, ++chegada);
  return [...tarefas].sort((a, b) => vez.get(b.id)! - vez.get(a.id)!);
}
/** A porcentagem inteira, que só anda para a frente até a tarefa parar. */
function avancar({ id, status, progress }: TaskActivityItem, topos: Map<string, number>) {
  if (status !== "running" && status !== "offline") { if (status !== "cancelling") topos.delete(id); return; }
  if (progress === undefined) return;
  const topo = Math.max(topos.get(id) ?? 0, Math.min(100, Math.floor(progress) || 0));
  topos.set(id, topo);
  return topo;
}

/** As tarefas longas em andamento: uma pílula que não atrapalha e, aberta, a lista com o que dá para fazer em cada uma. */
export const TaskActivity = forwardRef<HTMLDivElement, TaskActivityProps>(function TaskActivity({
  tasks, onCancel, onRetry, onDismiss, open, defaultOpen = false, onOpenChange, placement = "bottom-end", position = "fixed", labels, classNames: c = {}, className, ...props
}, ref) {
  const t = { ...padrao, ...labels }, encaixada = placement === "inline", idPainel = useId(), { fala, dizer } = useVoz();
  const raiz = useRef<HTMLDivElement>(null), caixa = useRef<HTMLDivElement>(null), palco = useRef<HTMLDivElement>(null), painel = useRef<HTMLDivElement>(null), lista = useRef<HTMLUListElement>(null), botao = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => raiz.current!);

  const [fora, setFora] = useState(nenhuma), vez = useRef(new Map<string, number>()), topos = useRef(new Map<string, number>());
  // Escrever nestes dois durante a renderização é seguro: repetir dá o mesmo resultado.
  const ordem = ordenar(tasks, vez.current).filter(x => !fora.has(x.id)), tem = ordem.length > 0;
  const [presente, setPresente] = useState(tem), [interno, setInterno] = useState(defaultOpen);
  if (tem && !presente) setPresente(true);
  // Na saída, a peça ainda mostra o que mostrava.
  const ultimo = useRef({ ordem, aberto: false }), agora = tem ? { ordem, aberto: open ?? interno } : ultimo.current, { aberto } = agora;
  const viva = useRef(tem);
  useIsoLayoutEffect(() => { ultimo.current = agora; viva.current = tem; });
  const [fica, setFica] = useState(aberto);
  if (aberto && !fica) setFica(true);

  const mudar = useEvento((abre: boolean) => { if (abre === (open ?? interno)) return; if (open === undefined) setInterno(abre); onOpenChange?.(abre); });
  useIsoLayoutEffect(() => { if (!aberto && fica) return aoParar(painel.current, () => setFica(false)); }, [aberto, fica]);
  useIsoLayoutEffect(() => {
    if (tem || !presente) return;
    // A próxima tarefa começa pela pílula.
    mudar(false);
    return aoParar(palco.current, () => setPresente(false));
  }, [tem, presente]);
  useLugar(raiz, caixa, position, tem && !encaixada);

  const emUso = useEvento(() => {
    const comMouse = window.matchMedia?.("(hover: hover)").matches ?? true;
    return [raiz.current, lista.current].some(no => no && ((comMouse && no.matches(":hover")) || no.matches(":focus-visible, :has(:focus-visible)")));
  });
  const trocou = useRef(new Map<string, number>()), andou = useRef(new Map<string, number>()), resta = useRef(new Map<string, number>());
  const dispensar = useEvento((ids: string[]) => {
    setFora(antes => new Set([...antes, ...ids]));
    ids.forEach(id => { resta.current.delete(id); onDismiss?.(id); });
  });
  /** A última ação de ponteiro. Agida a tarefa, a de baixo sobe: outro clique no mesmo ponto cairia nela. */
  const feito = useRef<{ id: string; x: number; y: number; quando: number } | null>(null);
  const longe = (e: { clientX: number; clientY: number }) => { const f = feito.current; return !f || Math.hypot(e.clientX - f.x, e.clientY - f.y) >= ANDOU; };
  const agir = useEvento((id: string, pedido: Pedido, e: MouseEvent) => {
    const { detail } = e, f = feito.current;
    // Dispensar vários no mesmo ponto é de propósito, e não perde nada.
    if (pedido !== "dismiss" && detail && f && f.id !== id && !longe(e) && ((e.nativeEvent as PointerEvent).pointerType === "mouse" || performance.now() - f.quando < MESMO_PONTO)) return;
    const tarefa = tasks.find(x => x.id === id), desde = (quando: Map<string, number>) => performance.now() - (quando.get(id) ?? -TROCA);
    // O botão trocou, ou a linha andou, debaixo de quem ia clicar. O foco do teclado anda junto com a linha.
    if (!tarefa || tarefa.status === "cancelling" || desde(trocou.current) < TROCA || (detail && desde(andou.current) < TROCA)) return;
    feito.current = detail ? { id, x: e.clientX, y: e.clientY, quando: performance.now() } : null;
    if (pedido === "dismiss") dispensar([id]);
    else if (pedido === "cancel") onCancel?.(id);
    else if (pedido === "retry") onRetry?.(id);
    else tarefa.actions?.[pedido]?.onAction();
  });

  // A conclusão sai sozinha, a não ser que tenha uma ação, que alguém esteja na lista ou que a página não esteja à vista.
  const prontas = ordem.filter(x => x.status === "done" && !x.actions?.length).map(x => x.id).join("\n");
  useEffect(() => {
    if (!prontas) return;
    const relogio = setInterval(() => {
      if (document.hidden || emUso()) { resta.current.clear(); return; }
      const saem = prontas.split("\n").filter(id => { const r = (resta.current.get(id) ?? LEITURA) - PASSO; resta.current.set(id, r); return r <= 0; });
      if (saem.length) dispensar(saem);
    }, PASSO);
    return () => clearInterval(relogio);
  }, [prontas, dispensar, emUso]);

  // O que aconteceu desde a última vez. O que já estava lá quando a peça nasceu não é novidade.
  const antes = useRef<Map<string, TaskActivityItem>>(undefined), novidades = useRef(new Map<string, [TaskActivityEvent, TaskActivityItem]>()), voz = useRef<ReturnType<typeof setTimeout>>(undefined);
  const falar = useEvento(() => {
    const porTipo = new Map<TaskActivityEvent, TaskActivityItem[]>();
    for (const [tipo, x] of novidades.current.values()) porTipo.set(tipo, [...porTipo.get(tipo) ?? [], x]);
    novidades.current.clear();
    voz.current = undefined;
    dizer([...porTipo].map(([tipo, quais]) => t.announce(tipo, quais)).join(". "));
  });
  useIsoLayoutEffect(() => {
    const de = antes.current, atuais = new Map(tasks.map(x => [x.id, x])), voltam: string[] = [];
    antes.current = atuais;
    if (!de) return;
    for (const x of tasks) {
      const era = de.get(x.id)?.status;
      if (era === x.status) continue;
      if (era && oferta(era) !== oferta(x.status)) trocou.current.set(x.id, performance.now());
      if (fora.has(x.id)) voltam.push(x.id);
      if (x.status !== "queued" && x.status !== "cancelling" && !(x.status === "running" && era === "offline")) novidades.current.set(x.id, [x.status, x]);
    }
    for (const [id, x] of de) if (!atuais.has(id)) {
      if (x.status === "cancelling") novidades.current.set(id, ["cancelled", { ...x, detail: undefined }]);
      if (fora.has(id)) voltam.push(id);
      for (const mapa of [vez, topos, trocou, andou, resta]) mapa.current.delete(id);
    }
    if (voltam.length) setFora(f => new Set([...f].filter(id => !voltam.includes(id))));
    if (novidades.current.size) voz.current ??= setTimeout(falar, VOZ);
  }, [tasks]);
  useEffect(() => () => { clearTimeout(voz.current); voz.current = undefined; }, []);

  // Some o botão em foco: o foco fica na lista e, sem ela, na pílula. Sem nada, volta para onde a pessoa estava.
  const veio = useRef<HTMLElement>(null);
  const destino = useMemo(() => ({ get current() { return (viva.current && (lista.current ?? botao.current)) || (veio.current?.isConnected ? veio.current : raiz.current); } }), []);
  useGuardarFoco(raiz, destino);
  useGuardarFoco(lista, destino);
  const entrou = (e: FocusEvent<HTMLElement>) => { const de = e.relatedTarget as HTMLElement | null; if (de && !raiz.current!.contains(de) && !lista.current?.contains(de)) veio.current = de; };
  useEsc(aberto && !encaixada, () => {
    if (!raiz.current!.contains(document.activeElement)) return false;
    mudar(false);
    botao.current?.focus({ preventScroll: true });
  });

  const principal = [...agora.ordem].sort((a, b) => urgencia.indexOf(a.status) - urgencia.indexOf(b.status))[0], uma = agora.ordem.length === 1 && !aberto ? principal : undefined;
  const porcento = uma && avancar(uma, topos.current), resumo = uma ? uma.title : t.summary(agora.ordem);
  const situacao = uma && (uma.status === "running" ? null : t[uma.status]);
  const chave = `${aberto} ${presente} ${resumo} ${situacao} ${agora.ordem.map(x => x.id + x.status).join()}`;

  const pilula = principal && (
    <button
      ref={botao} type="button" className={juntar(css.pilula, c.pill)} aria-expanded={aberto} aria-controls={aberto ? idPainel : undefined}
      // O Safari não dá foco ao botão clicado, e o Esc precisa dele.
      onClick={e => { e.currentTarget.focus({ preventScroll: true }); mudar(!aberto); }}
    >
      <Marca status={principal.status} progresso={porcento} />
      <span className={css.resumo}>{resumo}</span>
      {encaixada && !uma ? <span className={css.curto} aria-hidden="true">{agora.ordem.length}</span> : null}
      {uma ? situacao ? <>{" "}<span className={css.situacao}>{situacao}</span></> : <span className={leitor.srOnly}>, {t.running}</span> : null}
      {porcento === undefined ? null : <span className={css.conta} aria-hidden="true">{porcento}%</span>}
      <ChevronUp className={css.seta} size={14} {...traco} />
    </button>
  );
  const linhas = () => (
    <ul ref={lista} role="list" tabIndex={-1} aria-label={t.title} className={juntar(css.lista, c.list)} onPointerMove={e => { if (longe(e)) feito.current = null; }}>
      {agora.ordem.map(x => {
        const tipo = oferta(x.status), acoes = x.actions?.map(a => a.label).join("\n") ?? "";
        return (
          <Linha
            key={x.id} id={x.id} titulo={x.title} detalhe={x.detail} status={x.status} situacao={t[x.status]} progresso={avancar(x, topos.current)} acoes={acoes} agir={agir} classe={c.row} classeAcao={c.action}
            cancelar={tipo === "cancelar" && onCancel && x.canCancel !== false ? t.cancel : undefined}
            repetir={tipo === "repetir" && onRetry && x.canRetry !== false ? t.retry : undefined}
            dispensar={tipo === "repetir" || (tipo === "sair" && acoes) ? t.dismiss : undefined}
          />
        );
      })}
    </ul>
  );
  const vidro = useVidro(aberto ? "regular" : "thin");
  return (
    <div tabIndex={-1} {...props} ref={raiz} className={juntar(css.raiz, className)} data-placement={placement} data-position={position} onFocus={e => { props.onFocus?.(e); entrou(e); }}>
      {/* Existe antes do texto: senão, o leitor de tela não o anuncia. */}
      <span role="status" className={leitor.srOnly}>{fala}</span>
      {!presente ? null : encaixada ? (
        <>
          {pilula}
          <Ancorado id={idPainel} role="group" aria-label={t.title} tabIndex={-1} className={juntar(css.solta, c.bar)} aberto={aberto && tem} ancora={botao} side="top" align="end" aoFocar={no => no.focus({ preventScroll: true })} aoFechar={() => mudar(false)}>{linhas()}</Ancorado>
        </>
      ) : (
        <div ref={caixa} className={juntar(vidro.barra, css.caixa, c.bar)} {...vidro.atributos} data-aberta={aberto || undefined} data-state={tem ? "open" : "closed"} inert={inerte(!tem)}>
          <div ref={palco} className={css.palco}>
            {pilula}
            {aberto || fica ? <div ref={painel} id={idPainel} className={css.painel} data-inativa={aberto ? undefined : ""} inert={inerte(!aberto)}>{linhas()}</div> : null}
          </div>
        </div>
      )}
      <Movimento caixa={caixa} palco={palco} lista={lista} chave={chave} aberto={aberto} emUso={emUso} aoAndar={ids => ids.forEach(id => andou.current.set(id, performance.now()))} />
    </div>
  );
});
