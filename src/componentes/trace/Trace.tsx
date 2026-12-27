"use client";

import { forwardRef, useContext, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { textosSituacao } from "../../ia/situacao";
import { VozContexto } from "../../ia/voz";
import { juntar, type Appearance } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import painel from "../../pecas/painel.module.css";
import { Vao } from "../../pecas/Vao";
import { formatDuration } from "./duracao";
import { achar, problema, tempoTotal, terminou } from "./etapas";
import { Barra, Decorrido, Passos } from "./Passos";
import type { Comum, Escolha, Textos, TraceLabels, TracePart, TraceStatus, TraceStep } from "./tipos";
import styles from "./trace.module.css";

export type { TraceLabels, TracePart, TraceStatus, TraceStep } from "./tipos";

export interface TraceProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  steps: TraceStep[];
  label?: string;
  labels?: Partial<TraceLabels>;
  /** Junta em uma linha as etapas concluídas, menos as últimas: 3, ou quantas você disser. */
  collapse?: boolean | number;
  /** Uma linha acima da lista: a etapa da vez e, no fim, "5 etapas em 12 s". Abre e fecha a lista. */
  summary?: boolean;
  /** Com `summary`: a lista está aberta. Sem isto, ela se recolhe quando tudo dá certo. */
  open?: boolean;
  defaultOpen?: boolean;
  /** A pessoa abriu ou fechou pela linha de resumo. */
  onOpenChange?: (open: boolean) => void;
  /** O agent ainda trabalha, mesmo sem etapa em andamento: entre uma e outra, nada se recolhe nem se dá por concluído. */
  running?: boolean;
  /** Tempo total do resumo, em milissegundos. Padrão: calculado das etapas. */
  duration?: number;
  /** Troca a marca da situação. Sem retorno, fica a padrão. */
  renderMark?: (step: TraceStep) => ReactNode;
  /** Padrão `none`: sem caixa, para caber na conversa. */
  appearance?: Appearance;
  classNames?: Partial<Record<TracePart, string>>;
}

const etapas = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const textos: Textos = {
  ...textosSituacao, retry: "Repetir", cancel: "Cancelar", input: "Entrada", output: "Saída", since: "começou às",
  timeoutHint: "A ação pode ter acontecido mesmo assim. Confira antes de repetir.",
  actionError: "Não deu certo. Tente de novo.", truncated: "Mostrando só os primeiros 20 mil caracteres.", yes: "Sim", no: "Não", empty: "vazio",
  summary: (n, tempo) => `${etapas(n, "etapa", "etapas")}${tempo ? ` em ${tempo}` : ""}`,
  problems: n => `${n} com problema`, group: n => etapas(n, "etapa concluída", "etapas concluídas"),
};

const nenhuma: Comum["classes"] = {};
/** O objeto de antes, enquanto o conteúdo for o mesmo: `labels={{ … }}` escrito na tela não redesenha as linhas. */
function useEstavel<T extends object>(novo: T): T {
  const [atual, setAtual] = useState(novo);
  if (atual === novo || Object.entries({ ...atual, ...novo }).every(([k]) => atual[k as keyof T] === novo[k as keyof T])) return atual;
  setAtual(novo);
  return novo;
}

/** Só as etapas de fora: com as de dentro, o leitor de tela não pararia de falar. A espera e o que está em andamento vêm antes de um erro antigo. */
function daVez(steps: TraceStep[]) {
  return steps.find(p => p.status === "waiting") ?? steps.find(p => p.status === "running");
}
const ultimoProblema = (steps: TraceStep[]) => [...steps].reverse().find(p => terminou(p.status) && p.status !== "success");

/** O que dizer ao leitor de tela depois que a lista já apareceu. */
function useAviso(steps: TraceStep[], t: Textos, trabalhando: boolean) {
  const dizer = (p: TraceStep) => `${p.title}: ${t[p.status]}`, alvo = daVez(steps) ?? ultimoProblema(steps);
  const agora = alvo ? dizer(alvo) : !trabalhando && steps.length > 0 && steps.every(p => p.status === "success") ? t.success : "";
  const [aviso, setAviso] = useState(""), antes = useRef<{ agora: string; vistos: Map<string, TraceStatus> }>(null);
  useEffect(() => {
    const velho = antes.current;
    antes.current = { agora, vistos: new Map(steps.map(p => [p.id, p.status])) };
    if (!velho) return;
    // A falha costuma chegar junto com o começo da próxima etapa, que a calaria.
    const frases = steps.filter(p => problema(p.status) && velho.vistos.get(p.id) !== p.status).slice(-3).map(dizer);
    if (frases.length || velho.agora !== agora) setAviso([...new Set([...frases, agora])].filter(Boolean).join(". "));
  });
  return aviso;
}

export const Trace = forwardRef<HTMLDivElement, TraceProps>(function Trace({
  steps, label = "Passos", labels, collapse = false, summary = false, open, defaultOpen, onOpenChange, running = false, duration, renderMark,
  appearance = "none", classNames = nenhuma, className, onFocusCapture, ...props
}, ref) {
  const raiz = useRef<HTMLDivElement>(null), lista = useRef<HTMLDivElement>(null), foco = useRef<HTMLLIElement | null>(null), idLista = useId();
  useImperativeHandle(ref, () => raiz.current!, []);
  const t = useEstavel<Textos>({ ...textos, ...labels }), classes = useEstavel(classNames), calado = useContext(VozContexto), aviso = useAviso(steps, t, running);

  // Só o que a pessoa abriu ou fechou. O resto segue a situação: uma falha abre sozinha.
  const [escolha, setEscolha] = useState<Escolha>({});
  // `solta`: mexeu nela fora de um grupo. Fica à vista, para não sumir de quem está lendo.
  const abrir = useEvento<Parameters<Comum["abrir"]>, void>((id, aberto, solta) => setEscolha(e => ({ ...e, [id]: aberto, ...(solta ? { [`solta:${id}`]: true } : null) })));
  const agir = useEvento<Parameters<Comum["agir"]>, ReturnType<Comum["agir"]>>((id, acao) => achar(steps, id)?.[acao]?.());
  const manter = collapse === true ? 3 : collapse === false ? undefined : collapse;
  const comum = useMemo<Comum>(() => ({ textos: t, classes, renderMark, manter, abrir, agir }), [t, classes, renderMark, manter, abrir, agir]);
  const [montada, setMontada] = useState(false);
  useEffect(() => setMontada(true), []);

  // O botão em foco sumiu: vai para a etapa dele ou, se ela também sumiu, para a peça.
  useGuardarFoco(raiz, useMemo(() => ({
    get current() {
      let li: HTMLLIElement | null | undefined = foco.current;
      while (li && (!li.isConnected || li.closest("[inert]"))) li = li.parentElement?.closest("li");
      const alvo = li?.querySelector<HTMLElement>(":scope > div > button[aria-expanded]") ?? li ?? raiz.current;
      if (alvo && alvo.tagName !== "BUTTON") alvo.tabIndex = -1;
      return alvo;
    },
  }), []));

  const fim = !running && steps.length > 0 && steps.every(p => terminou(p.status)), deuCerto = fim && steps.every(p => p.status === "success");
  const [recolhida, setRecolhida] = useState(deuCerto), [mao, setMao] = useState(defaultOpen);
  useIsoLayoutEffect(() => {
    const el = lista.current;
    // Com o ponteiro ou o foco na lista, ela não foge.
    setRecolhida(deuCerto && !(el && (el.contains(document.activeElement) || el.matches(":hover"))));
  }, [deuCerto]);
  const aberta = open ?? mao ?? !recolhida;

  const corpo = <Passos steps={steps} comum={comum} escolha={escolha} label={label} entra={montada} />;
  // Aberta, a etapa da vez já aparece na lista: a linha de cima diz só a situação.
  const resumo = () => {
    const vez = daVez(steps) ?? (running || fim ? undefined : steps.find(p => p.status === "pending")), alvo = vez ?? (fim ? ultimoProblema(steps) ?? steps.at(-1) : undefined);
    const status = alvo?.status ?? "running", comecos = steps.flatMap(p => p.startedAt ?? []), tempo = duration ?? tempoTotal(steps), ruins = steps.filter(p => problema(p.status)).length;
    return (
      <div data-status={status} className={styles.resumo}>
        <Barra
          classes={classes} className={classes.summary} marca={(alvo && renderMark?.(alvo)) ?? <MarcaSituacao status={status} />}
          titulo={fim ? t.summary(steps.length, tempo === undefined ? undefined : formatDuration(tempo)) : vez && !aberta ? vez.title : t[status]}
          aberto={aberta} alvo={idLista} aoAbrir={() => { setMao(!aberta); onOpenChange?.(!aberta); }}
          lado={
            <>
              {fim ? (ruins ? <span className={styles.situacao}><span className={leitor.srOnly}>, </span>{t.problems(ruins)}</span> : null)
                : vez && !aberta ? <span className={styles.situacao}><span className={leitor.srOnly}>, </span>{t[vez.status]}</span> : null}
              {!fim && comecos.length ? <Decorrido desde={Math.min(...comecos)} texto={t.since} /> : null}
            </>
          }
        />
      </div>
    );
  };
  return (
    <div
      ref={raiz} data-appearance={appearance} className={juntar(painel.painel, styles.trace, className)} {...props}
      onFocusCapture={event => { foco.current = event.target.closest("li"); onFocusCapture?.(event); }}
    >
      {summary && (steps.length || running) ? resumo() : null}
      {summary ? <Vao open={aberta}><div ref={lista} id={idLista}>{corpo}</div></Vao> : corpo}
      {calado ? null : <div role="status" className={leitor.srOnly}>{aviso}</div>}
    </div>
  );
});
