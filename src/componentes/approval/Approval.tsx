"use client";

import { Clock, TriangleAlert, Undo2 } from "lucide-react";
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type HTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { useAction } from "../../ganchos/useAction";
import { useEsc } from "../../ganchos/useEsc";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import type { AgentStatus } from "../../ia/situacao";
import { useVoz } from "../../ia/voz";
import { juntar, type Appearance } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import painel from "../../pecas/painel.module.css";
import { Button } from "../button/Button";
import styles from "./approval.module.css";
import { chaveDe, Mudancas } from "./Mudancas";
import { escreverData, escreverFalta, lerData, useAgora, type DateLike } from "./prazo";
import { useParado } from "./useParado";

export type ApprovalStatus = "waiting" | "approved" | "denied" | "expired" | "superseded" | "failed" | "undone";
export type ApprovalRisk = "low" | "medium" | "high";

export interface ApprovalChange {
  /** Chave da edição em `onApprove`. Sem ela, vale o `label`. */
  id?: string;
  label: string;
  /** Sem `before`, o campo é novo. `null` ou `""` aparece como "vazio". */
  before?: ReactNode;
  after?: ReactNode;
  /** A pessoa pode ajustar o texto de `after` antes de aprovar. */
  editable?: boolean;
}

export interface ApprovalLabels extends Record<ApprovalStatus | ApprovalRisk, string> {
  requestedBy: string; by: string; scope: string;
  before: string; after: string; empty: string; more: string; showRequest: string;
  reversible: string; irreversible: string; expires: string; maybeExpired: string;
  deny: string; denyConfirm: string; back: string; reason: string; optional: string; reasonMissing: string; confirmationMissing: string;
  sending: string; sent: string; error: string; moved: string;
  undo: string; undoUntil: string;
}
export type ApprovalPart = "header" | "title" | "description" | "meta" | "changes" | "body" | "facts" | "warning" | "reason" | "error" | "actions" | "approve" | "deny" | "receipt" | "undo";

export interface ApprovalProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Quem manda é o servidor: a peça só mostra. */
  status: ApprovalStatus;
  /** O que vai acontecer: "Enviar lembrete para 3 clientes". */
  title: string;
  /** Muda quando o pedido é outro, ou quando a IA muda o que quer fazer. O que a pessoa digitou no anterior não passa adiante. */
  requestId?: string;
  /** Por que a IA pede isto. */
  description?: ReactNode;
  requestedBy: string;
  /** No alto, à direita: "1 de 3". */
  meta?: ReactNode;
  changes?: ApprovalChange[];
  /** Quantas mudanças aparecem antes de "Mostrar mais". */
  maxChanges?: number;
  /** Conteúdo próprio, depois das mudanças: prévia, campos, escolha de quem recebe. Só enquanto espera. */
  children?: ReactNode;
  /** Quem ou o que é atingido: "312 clientes". */
  scope?: ReactNode;
  risk?: ApprovalRisk;
  /** Obrigatória: a tela sempre diz se dá para desfazer. Um texto explica como. */
  reversible: boolean | string;
  expiresAt?: DateLike;
  /** O verbo da ação, nunca "OK". */
  confirmLabel: string;
  /** Texto de uma caixa que a pessoa precisa marcar antes de aprovar. */
  confirmation?: string;
  /** Por que ainda não dá para aprovar. Com ela, o botão espera. */
  blockedReason?: string;
  /** Troca o botão de aprovar por outro controle, como o `HoldToConfirm`. */
  renderApprove?: (context: { approve: () => void; label: string; busy: boolean }) => ReactNode;
  denyReason?: "optional" | "required" | "none";
  onApprove: (decision: { edits: Record<string, string> }) => void | Promise<unknown>;
  onDeny: (reason?: string) => void | Promise<unknown>;
  /** Decisão a caminho, quando quem envia não devolve a promessa. */
  busy?: boolean;
  /** Esperando: por que a decisão não foi aceita. Em `failed`: o que houve com a ação. */
  error?: ReactNode;
  decidedBy?: string;
  decidedAt?: DateLike;
  /** O motivo da recusa, ou outra anotação do recibo. */
  decisionNote?: ReactNode;
  onUndo?: () => void | Promise<unknown>;
  undoUntil?: DateLike;
  /** Botões a mais, nas duas fases. */
  actions?: ReactNode;
  appearance?: Appearance;
  labels?: Partial<ApprovalLabels>;
  /** Uma classe para cada parte. */
  classNames?: Partial<Record<ApprovalPart, string>>;
}

const textos: ApprovalLabels = {
  waiting: "Esperando sua aprovação", approved: "Aprovada", denied: "Recusada", expired: "O prazo venceu sem decisão",
  superseded: "Substituída por um pedido mais novo", failed: "mas a ação falhou", undone: "Desfeita",
  low: "Risco baixo", medium: "Risco médio", high: "Risco alto",
  requestedBy: "Pedido por", by: "por", scope: "Alcance:",
  before: "Antes", after: "Depois", empty: "vazio", more: "Mostrar mais", showRequest: "Ver o que foi pedido",
  reversible: "Dá para desfazer", irreversible: "Não dá para desfazer", expires: "Vence", maybeExpired: "O prazo pode ter vencido. Se você decidir agora, o sistema confirma se ainda vale.",
  deny: "Recusar", denyConfirm: "Confirmar recusa", back: "Voltar", reason: "Motivo da recusa", optional: "(opcional)", reasonMissing: "Conte o motivo para recusar.", confirmationMissing: "Marque a caixa para continuar.",
  sending: "Enviando…", sent: "Enviado. Esperando a confirmação…", error: "Não foi possível confirmar sua decisão. Tente de novo.", moved: "O pedido mudou de lugar na hora do clique. Confira e clique de novo.",
  undo: "Desfazer", undoUntil: "Dá para desfazer até",
};
const marcas: Record<Exclude<ApprovalStatus, "undone">, AgentStatus> = { waiting: "waiting", approved: "success", denied: "denied", expired: "timeout", superseded: "cancelled", failed: "error" };
const temAutor: ApprovalStatus[] = ["approved", "denied", "undone", "failed"];

interface Fase {
  pedido?: string;
  /** A situação à vista: durante o envio, continua a de antes, até a resposta chegar. */
  situacao: ApprovalStatus;
  recusando?: boolean; motivo: string; marcado?: boolean; edicoes: Record<string, string>; tudo?: boolean;
  nota?: string; faltou?: boolean;
  envio?: { qual: "approve" | "deny" | "undo"; promessa: boolean };
}
const nova = (pedido: string | undefined, situacao: ApprovalStatus): Fase => ({ pedido, situacao, motivo: "", edicoes: {} });

/** A linha que esvazia até o fim do prazo de desfazer. A duração é a do momento em que apareceu. */
function Contagem({ ms }: { ms: number }) {
  const [duracao] = useState(ms);
  return <i className={styles.contagem} style={{ animationDuration: `${duracao}ms` }} aria-hidden="true" />;
}

/** O pedido da IA que depende de uma pessoa: o que vai acontecer, o que muda, aprovar ou recusar, e o recibo da decisão. */
export const Approval = forwardRef<HTMLDivElement, ApprovalProps>(function Approval({
  status, title, requestId, description, requestedBy, meta, changes = [], maxChanges = 6, children, scope, risk, reversible, expiresAt,
  confirmLabel, confirmation, blockedReason, renderApprove, denyReason = "optional", onApprove, onDeny, busy = false, error,
  decidedBy, decidedAt, decisionNote, onUndo, undoUntil, actions, appearance = "panel", labels, classNames: c = {}, className, ...props
}, ref) {
  const t = { ...textos, ...labels }, id = useId(), { fala, dizer, calado } = useVoz();
  const raiz = useRef<HTMLDivElement>(null), alvo = useRef<HTMLDivElement>(null), acoes = useRef<HTMLDivElement>(null);
  const campoMotivo = useRef<HTMLTextAreaElement>(null), caixa = useRef<HTMLInputElement>(null), botaoRecusar = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => raiz.current!);

  const enviar = useRef<() => void | Promise<unknown>>(() => {});
  const acao = useAction({ resetAfterMs: 0, onAction: async () => { await enviar.current(); } });
  const [guardada, setFase] = useState(() => nova(requestId, status));
  const mudar = (parte: Partial<Fase>) => setFase(f => ({ ...f, ...parte }));
  let fase = guardada;
  if (fase.pedido !== requestId) setFase(fase = nova(requestId, status));
  const pendente = !!fase.envio && acao.status === "pending";
  if (!pendente && fase.situacao !== status) setFase(fase = { ...fase, situacao: status, recusando: false, nota: undefined, envio: undefined });
  const { situacao, envio, recusando = false } = fase, esperando = situacao === "waiting";
  // A promessa cumpriu, mas a situação ainda é a mesma: soltar os botões deixaria aprovar duas vezes.
  const enviado = !!envio?.promessa && acao.status === "success" && !error;
  const travado = busy || pendente || enviado, ocupado = busy || enviado || (pendente && acao.busy);
  const falhou = !travado && ((envio && acao.status === "error") || (esperando && error)) ? (error ?? t.error) : null;

  const prazo = lerData(esperando ? expiresAt : undoUntil), agora = useAgora(prazo?.getTime(), !esperando);
  const falta = prazo && agora !== null ? prazo.getTime() - agora : Infinity;
  const quando = lerData(decidedAt);
  const assinatura = (temAutor.includes(situacao) && decidedBy ? ` ${t.by} ${decidedBy}` : "") + (quando && agora !== null ? ` ${escreverData(quando, agora)}` : "");
  const frase = situacao === "failed" ? `${t.approved}${assinatura}, ${t.failed}` : t[situacao] + assinatura;
  const [noDesfazer, setNoDesfazer] = useState(false);
  const desfazer = !!onUndo && (situacao === "approved" || situacao === "denied") && (falta > 0 || noDesfazer || travado);

  const parado = useParado(acoes, [requestId, situacao, recusando].join());

  const agir = (qual: NonNullable<Fase["envio"]>["qual"], fazer: () => void | Promise<unknown>) => {
    if (travado) return;
    enviar.current = () => {
      mudar({ envio: { qual, promessa: true }, nota: undefined, faltou: false });
      const volta = fazer();
      // Sem promessa não há como saber o fim: só o clique repetido é barrado.
      if (!volta?.then) mudar({ envio: { qual, promessa: false } });
      return volta;
    };
    acao.run();
  };
  const aprovar = () => {
    if (travado || blockedReason) return;
    if (confirmation && !fase.marcado) { mudar({ faltou: true }); caixa.current?.focus(); return; }
    const originais = new Map(changes.map(m => [chaveDe(m), m.after]));
    agir("approve", () => onApprove({ edits: Object.fromEntries(Object.entries(fase.edicoes).filter(([k, v]) => v !== originais.get(k))) }));
  };
  const recusar = () => {
    if (travado) return;
    if (denyReason !== "none" && !recusando) { mudar({ recusando: true, nota: undefined, faltou: false }); return; }
    const motivo = fase.motivo.trim();
    if (denyReason === "required" && !motivo) { mudar({ faltou: true }); campoMotivo.current?.focus(); return; }
    agir("deny", () => onDeny(motivo || undefined));
  };
  const voltar = () => { if (!travado) mudar({ recusando: false, nota: undefined, faltou: false }); };
  // Clique que chegou logo depois de os botões mudarem de lugar. O do teclado não depende do lugar (detail 0).
  const conferir = (e: MouseEvent) => {
    if (!e.detail || travado || parado(e.timeStamp)) return;
    e.preventDefault();
    e.stopPropagation();
    mudar({ nota: t.moved });
    dizer(t.moved);
  };
  useEsc(recusando, () => { if (!raiz.current?.contains(document.activeElement)) return false; voltar(); });

  // A resposta que interessa já virou `status` ou `error`; e a do pedido anterior não trava o novo.
  const soltar = useEvento((cancelar: boolean) => { if (cancelar) acao.cancel(); acao.reset(); });
  const antes = useRef({ requestId, recusando, situacao });
  useEffect(() => { soltar(false); }, [status, error, soltar]);
  useIsoLayoutEffect(() => {
    const a = antes.current;
    antes.current = { requestId, recusando, situacao };
    if (a.requestId !== requestId) {
      soltar(true);
      // No botão de aprovar, um segundo Enter aprovaria o pedido novo sem leitura.
      if (raiz.current!.contains(document.activeElement)) alvo.current?.focus({ preventScroll: true });
    } else if (a.situacao === situacao && a.recusando !== recusando) (recusando ? campoMotivo : botaoRecusar).current?.focus();
  }, [requestId, recusando, situacao, soltar]);
  useGuardarFoco(raiz, alvo);

  const falar = useEvento(() => dizer(esperando ? `${t.waiting}: ${title}` : `${title}: ${frase}${desfazer ? `. ${t.reversible}` : ""}`));
  const dita = useRef(situacao);
  useEffect(() => {
    const mudou = dita.current !== situacao;
    dita.current = situacao;
    if (!esperando) { if (mudou) falar(); return; }
    if (calado) return;
    // Depois de a região existir na página; senão, o leitor de tela não percebe o texto.
    const id = setTimeout(falar, 100);
    return () => clearTimeout(id);
  }, [situacao, esperando, requestId, calado, falar]);
  useEffect(() => { if (ocupado) dizer(t.sending); }, [ocupado, t.sending, dizer]);

  const lista = changes.length ? (
    <Mudancas changes={changes} max={fase.tudo ? Infinity : maxChanges} aoVerTudo={() => mudar({ tudo: true })} edicoes={fase.edicoes} travado={travado} textos={t} className={c.changes}
      aoEditar={esperando ? (chave, texto) => setFase(f => ({ ...f, edicoes: { ...f.edicoes, [chave]: texto } })) : undefined} />
  ) : null;
  const caixaDeAviso = esperando && (reversible === false || confirmation);
  const recado = ocupado ? (enviado ? t.sent : t.sending) : fase.nota ?? (esperando && !recusando ? blockedReason : undefined);
  const extra = { "aria-disabled": travado || undefined };

  return (
    <div role="group" aria-labelledby={`${id}-t`} {...props} ref={raiz} className={juntar(painel.painel, styles.approval, className)} data-appearance={appearance} data-status={situacao} data-risk={risk}>
      {esperando ? (
        <>
          <div ref={alvo} tabIndex={-1} className={juntar(styles.cabecalho, c.header)}>
            <h3 id={`${id}-t`} className={juntar(styles.titulo, c.title)}>{title}</h3>
            {meta ? <span className={juntar(styles.meta, c.meta)}>{meta}</span> : null}
            {description ? <div className={juntar(styles.descricao, c.description)}>{description}</div> : null}
          </div>
          {lista}
          {children ? <div className={c.body}>{children}</div> : null}
          <ul role="list" className={juntar(styles.fatos, c.facts)}>
            {risk ? <li className={styles.risco}>{risk === "low" ? null : <TriangleAlert {...traco} size={14} />}{t[risk]}</li> : null}
            {scope ? <li>{t.scope} {scope}</li> : null}
            {reversible ? <li>{reversible === true ? t.reversible : reversible}</li> : null}
            <li>{t.requestedBy} {requestedBy}</li>
            {prazo && agora !== null ? falta > 0 || travado
              ? <li><Clock {...traco} size={14} />{`${t.expires} ${escreverData(prazo, agora)}${falta > 0 ? escreverFalta(falta) : ""}`}</li>
              : <li className={styles.vencido}><Clock {...traco} size={14} />{t.maybeExpired}</li> : null}
          </ul>
          {caixaDeAviso ? (
            <div className={juntar(styles.alerta, c.warning)} data-forte={reversible === false || undefined}>
              {reversible === false ? <p><TriangleAlert {...traco} size={16} /><strong>{t.irreversible}</strong></p> : null}
              {confirmation ? (
                <label className={styles.confirma}>
                  <input ref={caixa} type="checkbox" checked={!!fase.marcado} disabled={travado} aria-invalid={(fase.faltou && !fase.marcado && !recusando) || undefined} aria-describedby={fase.faltou ? `${id}-f` : undefined}
                    onChange={e => mudar({ marcado: e.target.checked, faltou: false })} />
                  <span>{confirmation}</span>
                </label>
              ) : null}
              {fase.faltou && !recusando ? <p id={`${id}-f`} className={styles.falta}>{t.confirmationMissing}</p> : null}
            </div>
          ) : null}
          {recusando ? (
            <div className={juntar(styles.motivo, c.reason)}>
              <label htmlFor={`${id}-m`}>{t.reason} {denyReason === "optional" ? <span>{t.optional}</span> : null}</label>
              <textarea ref={campoMotivo} id={`${id}-m`} className={styles.texto} rows={2} readOnly={travado} value={fase.motivo} aria-invalid={fase.faltou || undefined} aria-describedby={fase.faltou ? `${id}-f` : undefined}
                onChange={e => mudar({ motivo: e.target.value, faltou: false })} />
              {fase.faltou ? <p id={`${id}-f`} className={styles.falta}>{t.reasonMissing}</p> : null}
            </div>
          ) : null}
        </>
      ) : (
        <div ref={alvo} tabIndex={-1} className={juntar(styles.recibo, c.receipt)}>
          {situacao === "undone" ? <Undo2 {...traco} size={18} className={styles.desfeita} /> : <MarcaSituacao status={marcas[situacao]} />}
          <div className={styles.dizeres}>
            <h3 id={`${id}-t`} className={juntar(styles.titulo, c.title)}>{title}</h3>
            <p>{frase}</p>
            {situacao === "failed" && error ? <div className={juntar(styles.falta, c.error)}>{error}</div> : null}
            {decisionNote ? <div>{decisionNote}</div> : null}
            {desfazer && prazo && falta > 60_000 && agora !== null ? <p>{t.undoUntil} {escreverData(prazo, agora).replace(/^às /, "")}</p> : null}
            {lista ? <details><summary>{t.showRequest}</summary>{lista}</details> : null}
          </div>
        </div>
      )}
      {falhou ? <div role="alert" className={juntar(styles.falta, c.error)}>{falhou}</div> : null}
      {esperando || desfazer || actions ? (
        // Tecla presa repete o clique: depois de uma falha, enviaria de novo sozinha.
        <div ref={acoes} className={juntar(styles.acoes, c.actions)} onClickCapture={conferir} onKeyDown={e => { if (e.repeat && e.key === "Enter") e.preventDefault(); }}>
          {esperando ? recusando ? (
            <>
              <Button key="recusa" variant="danger" className={juntar(styles.botao, c.deny)} loading={ocupado} onClick={recusar} {...extra}>{t.denyConfirm}</Button>
              <Button key="voltar" variant="ghost" className={styles.botao} onClick={voltar} {...extra}>{t.back}</Button>
            </>
          ) : (
            <>
              {renderApprove ? renderApprove({ approve: aprovar, label: confirmLabel, busy: travado }) : (
                <Button key="aprovar" variant={risk === "high" ? "danger-solid" : "primary"} className={juntar(styles.botao, c.approve)} loading={ocupado && envio?.qual !== "deny"} onClick={aprovar} aria-describedby={blockedReason ? `${id}-r` : undefined} aria-disabled={travado || !!blockedReason || undefined}>{confirmLabel}</Button>
              )}
              <Button key="recusar" ref={botaoRecusar} variant="secondary" className={juntar(styles.botao, c.deny)} loading={ocupado && envio?.qual === "deny"} onClick={recusar} {...extra}>{t.deny}</Button>
            </>
          ) : null}
          {actions}
          {desfazer ? (
            <Button variant="ghost" className={juntar(styles.botao, styles.desfazer, c.undo)} loading={ocupado} onClick={() => agir("undo", onUndo!)} onFocus={() => setNoDesfazer(true)} onBlur={() => setNoDesfazer(false)} {...extra}>
              {t.undo}{falta > 0 && falta <= 60_000 ? <span className={styles.segundos} aria-hidden="true">{Math.ceil(falta / 1000)} s</span> : null}
            </Button>
          ) : null}
        </div>
      ) : null}
      {recado ? <p id={`${id}-r`} className={styles.recado}>{recado}</p> : null}
      {desfazer && prazo && falta > 0 && falta <= 60_000 ? <Contagem key={prazo.getTime()} ms={falta} /> : null}
      <span role="status" className={leitor.srOnly}>{fala}</span>
    </div>
  );
});
