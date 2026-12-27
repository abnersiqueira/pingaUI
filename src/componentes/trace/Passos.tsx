"use client";

import { ChevronRight } from "lucide-react";
import { memo, useId, useState, type MouseEvent, type ReactNode } from "react";
import { useAction } from "../../ganchos/useAction";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { juntar } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import { traco } from "../../pecas/icone";
import { Vao } from "../../pecas/Vao";
import { Button } from "../button/Button";
import { formatDuration } from "./duracao";
import { abreSozinho, agrupar, mesma, problema, tempoTotal, terminou } from "./etapas";
import { useRelogio } from "./relogio";
import type { Comum, Escolha, TraceStep } from "./tipos";
import { Valor } from "./Valor";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./trace.module.css";

const pausa = <span className={leitor.srOnly}>, </span>;

/** Quanto já levou. O número fica fora do nome da linha: nela com o foco, o leitor de tela o repetiria a cada segundo. */
export function Decorrido({ desde, texto }: { desde: number; texto: string }) {
  const agora = useRelogio(), s = agora === null ? 0 : agora - Math.floor(desde / 1000);
  if (s < 1) return null;
  return (
    <>
      <span className={leitor.srOnly}>, {texto} {new Date(desde).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
      <span className={styles.duracao} aria-hidden="true">{formatDuration(s * 1000)}</span>
    </>
  );
}

interface BarraProps { classes: Comum["classes"]; marca: ReactNode; icone?: ReactNode; titulo: string; lado?: ReactNode; aberto?: boolean; alvo?: string; aoAbrir?: () => void; className?: string }

/** Uma linha: marca, título e o que vem à direita. Só é botão quando há o que abrir. */
export function Barra({ classes, marca, icone, titulo, lado, aberto, alvo, aoAbrir, className }: BarraProps) {
  const dentro = (
    <>
      <span className={juntar(styles.icone, classes.mark)} aria-hidden="true">{marca}</span>
      {icone ? <span className={juntar(styles.icone, classes.icon)} aria-hidden="true">{icone}</span> : null}
      <span className={juntar(styles.titulo, classes.title)}>{titulo}</span>
      <span className={juntar(styles.lado, classes.side)}>{lado}</span>
    </>
  );
  const classe = juntar(styles.linha, classes.row, className);
  return aoAbrir ? (
    <button type="button" className={classe} aria-expanded={aberto} aria-controls={aberto ? alvo : undefined} onClick={aoAbrir}>
      {dentro}<ChevronRight {...traco} size={14} className={styles.seta} />
    </button>
  ) : <div className={classe}>{dentro}</div>;
}

const acaoDe = (p: TraceStep) => (p.onRetry && (p.status === "cancelled" || problema(p.status)) ? "onRetry" : p.onCancel && !terminou(p.status) ? "onCancel" : undefined);

function Acao({ passo: p, qual, comum: { textos: t, classes, agir } }: { passo: TraceStep; qual: "onRetry" | "onCancel"; comum: Comum }) {
  const { status, busy, run } = useAction({ onAction: () => agir(p.id, qual), resetAfterMs: 0 }), texto = qual === "onRetry" ? t.retry : t.cancel;
  // Repetir pode trocar este botão por "Cancelar" na hora: o segundo clique não pode cair nele.
  const clicar = (event: MouseEvent) => { guardarDuploClique(event.nativeEvent); run(); };
  return (
    <>
      <Button size="sm" variant={qual === "onRetry" ? "secondary" : "ghost"} loading={busy} onClick={clicar} aria-label={`${texto}: ${p.title}`} className={juntar(styles.acao, qual === "onCancel" && styles.cancelar, classes.actions)}>{texto}</Button>
      {status === "error" ? <div role="alert" className={juntar(styles.nota, classes.hint)}>{t.actionError}</div> : null}
    </>
  );
}

interface LinhaProps { passo: TraceStep; comum: Comum; escolha: Escolha; noGrupo: boolean; entra: boolean }

const Linha = memo(function Linha({ passo: p, comum, escolha, noGrupo, entra }: LinhaProps) {
  const { textos: t, classes, renderMark, abrir } = comum, id = useId();
  // Só a que chega depois entra com movimento, e uma vez.
  const [nova] = useState(entra);
  const abre = Boolean(p.detail || p.steps?.length || p.input !== undefined || p.output !== undefined), aberto = abre && (escolha[p.id] ?? abreSozinho(p));
  const qual = acaoDe(p);
  return (
    <li data-status={p.status} data-nova={nova || undefined} className={classes.step}>
      <div className={styles.topo}>
        <Barra
          classes={classes} marca={renderMark?.(p) ?? <MarcaSituacao status={p.status} />} icone={p.icon} titulo={p.title}
          aberto={aberto} alvo={id} aoAbrir={abre ? () => abrir(p.id, !aberto, !noGrupo) : undefined}
          lado={
            <>
              {p.result != null ? <span className={classes.result}>{pausa}{p.result}</span> : null}
              {/* Concluída, a marca já diz: o texto fica só para o leitor de tela. */}
              <span className={p.status === "success" ? leitor.srOnly : styles.situacao}>{pausa}{t[p.status]}</span>
              {p.duration !== undefined ? <span className={styles.duracao}>{pausa}{formatDuration(p.duration)}</span>
                : p.startedAt !== undefined && (p.status === "running" || p.status === "waiting") ? <Decorrido desde={p.startedAt} texto={t.since} /> : null}
            </>
          }
        />
        {qual ? <Acao key={qual} passo={p} qual={qual} comum={comum} /> : null}
        {p.status === "timeout" ? <div className={juntar(styles.nota, classes.hint)}>{t.timeoutHint}</div> : null}
      </div>
      {abre ? (
        <Vao open={aberto}>
          <div id={id} className={juntar(styles.dentro, classes.content)}>
            {p.detail ? <div className={styles.detalhe}>{p.detail}</div> : null}
            {p.input !== undefined ? <Valor valor={p.input} nome={t.input} textos={t} className={classes.data} /> : null}
            {p.output !== undefined ? <Valor valor={p.output} nome={t.output} textos={t} className={classes.data} /> : null}
            {p.steps?.length ? <Passos steps={p.steps} comum={comum} escolha={escolha} label={p.title} /> : null}
          </div>
        </Vao>
      ) : null}
    </li>
  );
}, (a, b) => a.comum === b.comum && a.noGrupo === b.noGrupo && mesma(a.passo, b.passo)
  && (a.escolha === b.escolha || (!b.passo.steps && a.escolha[b.passo.id] === b.escolha[b.passo.id])));

function Grupo({ steps, comum, escolha }: { steps: TraceStep[]; comum: Comum; escolha: Escolha }) {
  const { textos: t, classes, abrir } = comum, id = useId(), chave = `grupo:${steps[0]!.id}`, aberto = escolha[chave] ?? false, tempo = tempoTotal(steps), nome = t.group(steps.length);
  return (
    <li data-status="success" className={classes.step}>
      <div className={styles.topo}>
        <Barra
          classes={classes} marca={<MarcaSituacao status="success" />} titulo={nome} aberto={aberto} alvo={id} aoAbrir={() => abrir(chave, !aberto)}
          lado={tempo !== undefined ? <span className={styles.duracao}>{pausa}{formatDuration(tempo)}</span> : null}
        />
      </div>
      <Vao open={aberto}><div id={id}><Passos steps={steps} comum={comum} escolha={escolha} label={nome} noGrupo /></div></Vao>
    </li>
  );
}

interface PassosProps { steps: TraceStep[]; comum: Comum; escolha: Escolha; label?: string; noGrupo?: boolean; entra?: boolean }

export function Passos({ steps, comum, escolha, label, noGrupo = false, entra = false }: PassosProps) {
  return (
    <ol role="list" aria-label={label} className={juntar(styles.lista, comum.classes.list)}>
      {agrupar(steps, noGrupo ? undefined : comum.manter, escolha).map(p => Array.isArray(p)
        ? <Grupo key={`grupo:${p[0]!.id}`} steps={p} comum={comum} escolha={escolha} />
        : <Linha key={p.id} passo={p} comum={comum} escolha={escolha} noGrupo={noGrupo} entra={entra} />)}
    </ol>
  );
}
