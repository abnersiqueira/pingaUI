"use client";

import { Check, CircleAlert } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type MouseEvent, type ReactNode, type Ref } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import { traco } from "../../pecas/icone";
import indicador from "../../pecas/indicador.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Troca } from "../../pecas/Troca";
import { HoldToConfirm } from "../hold-to-confirm/hold-to-confirm";
import styles from "./confirm-morph.module.css";

export type ConfirmMorphState = "idle" | "confirming" | "pending" | "done" | "error";
export type ConfirmMorphMode = "press" | "hold" | "countdown";
export interface ConfirmMorphProps {
  label: ReactNode;
  icon?: ReactNode;
  /** A pergunta. */
  prompt?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  doneLabel?: string;
  errorLabel?: string;
  retryLabel?: string;
  undoLabel?: string;
  undoingLabel?: string;
  tone?: "danger" | "neutral";
  /** `press`: um clique. `hold`: segurar. `countdown`: o botão só aceita o clique depois da contagem. */
  confirmMode?: ConfirmMorphMode;
  /** Em ms, em `hold`. */
  holdDuration?: number;
  /** Em segundos, em `countdown`. */
  countdown?: number;
  /** Como dizer a espera ao leitor de tela, em `countdown`. */
  countdownLabel?: string;
  onConfirm?: () => void | Promise<unknown>;
  /** Com ela, o resultado mostra o botão de desfazer. */
  onUndo?: () => void | Promise<unknown>;
  onCancel?: () => void;
  state?: ConfirmMorphState;
  defaultState?: ConfirmMorphState;
  onStateChange?: (state: ConfirmMorphState) => void;
  /** Quanto a pergunta espera, em ms. */
  confirmTimeout?: number;
  /** Quanto o resultado fica, em ms. */
  resultTimeout?: number;
  cancelOnOutsidePress?: boolean;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const ConfirmMorph = forwardRef<HTMLDivElement, Omit<ConfirmMorphProps, "ref">>(function ConfirmMorph({
  label, icon, prompt = "Tem certeza?", confirmLabel = "Excluir", cancelLabel = "Cancelar", pendingLabel = "Excluindo", doneLabel = "Excluído", errorLabel = "Não foi possível concluir", retryLabel = "Tentar de novo", undoLabel = "Desfazer", undoingLabel = "Restaurando",
  tone = "danger", confirmMode = "press", holdDuration = 1000, countdown = 3, countdownLabel, onConfirm, onUndo, onCancel, state, defaultState = "idle", onStateChange, confirmTimeout = 6000, resultTimeout = 5000, cancelOnOutsidePress = true, disabled = false, className,
}, ref) {
  const raiz = useRef<HTMLDivElement>(null), dentro = useRef(false), vez = useRef(0);
  const [proprio, setProprio] = useState(defaultState), [desfazendo, setDesfazendo] = useState(false), [falta, setFalta] = useState(0), [aviso, setAviso] = useState("");
  const estado = state ?? proprio;
  useImperativeHandle(ref, () => raiz.current!);
  const ir = useEvento((novo: ConfirmMorphState) => { if (novo !== estado) { setProprio(novo); onStateChange?.(novo); } });
  /** Roda a ação e diz se deu certo. Só a última conta. */
  const esperar = async (acao: (() => void | Promise<unknown>) | undefined, certo: () => void) => {
    const esta = ++vez.current;
    try { await acao?.(); if (esta === vez.current) certo(); } catch { if (esta === vez.current) { setDesfazendo(false); ir("error"); } }
  };
  const confirmar = () => {
    const resposta = onConfirm?.();
    if (!(resposta instanceof Promise)) { ir("done"); return; }
    ir("pending");
    void esperar(() => resposta, () => ir("done"));
  };
  const desfazer = () => { setDesfazendo(true); void esperar(onUndo, () => { setDesfazendo(false); setAviso(""); ir("idle"); }); };
  const desistir = useEvento(() => { setAviso("Cancelado"); onCancel?.(); ir("idle"); });

  useEffect(() => {
    if (estado === "confirming") setFalta(confirmMode === "countdown" ? countdown : 0);
    const ms = estado === "confirming" ? confirmTimeout + (confirmMode === "countdown" ? countdown * 1000 : 0) : (estado === "done" || estado === "error") && !desfazendo ? resultTimeout : 0;
    if (!ms) return;
    const espera = setTimeout(() => { if (estado === "confirming") desistir(); else ir("idle"); }, ms);
    return () => clearTimeout(espera);
  }, [estado, desfazendo, confirmMode, countdown, confirmTimeout, resultTimeout, desistir, ir]);
  useEffect(() => {
    if (falta <= 0) return;
    const espera = setTimeout(() => setFalta(falta - 1), 1000);
    return () => clearTimeout(espera);
  }, [falta]);
  useEffect(() => {
    if (estado !== "confirming" || !cancelOnOutsidePress) return;
    const fora = (event: PointerEvent) => { if (!raiz.current!.contains(event.target as Node)) desistir(); };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [estado, cancelOnOutsidePress, desistir]);
  // O botão em foco sai a cada passo: o foco vai para o principal do novo, se ele estava aqui.
  useIsoLayoutEffect(() => {
    if (dentro.current && (!document.activeElement || document.activeElement === document.body || raiz.current!.contains(document.activeElement))) (raiz.current!.querySelector<HTMLElement>("[data-principal]") ?? raiz.current!).focus({ preventScroll: true });
  }, [estado, desfazendo]);

  const botao = (tipo: string, props: { texto: ReactNode; principal?: boolean; parado?: boolean; aoClicar: () => void }) => (
    <button
      type="button" className={`${toque.toque} ${styles.botao}`} data-tipo={tipo} data-principal={props.principal || undefined} aria-disabled={props.parado || undefined}
      onKeyDown={event => { if (event.repeat && event.key === "Enter") event.preventDefault(); }}
      // Outra ação aparece no mesmo ponto da tela.
      onClick={(event: MouseEvent) => { if (props.parado) return; guardarDuploClique(event.nativeEvent); props.aoClicar(); }}
    >{props.texto}</button>
  );
  const espera = <span className={indicador.spinner} data-spinning="" aria-hidden="true" />;
  const face = {
    idle: () => <button type="button" className={`${toque.toque} ${styles.botao}`} data-principal="" disabled={disabled} onClick={event => { guardarDuploClique(event.nativeEvent); setAviso(""); ir("confirming"); }}>{icon ? <span className={styles.icone} aria-hidden="true">{icon}</span> : null}{label}</button>,
    confirming: () => <>
      <span className={styles.texto}>{prompt}</span>
      {botao("cancelar", { texto: cancelLabel, aoClicar: desistir })}
      {confirmMode === "hold"
        ? <HoldToConfirm label={confirmLabel} icon={null} tone={tone} duration={holdDuration} confirmed={false} onConfirm={confirmar} className={styles.segurar} data-principal="" />
        : botao(tone, { texto: <>{confirmLabel}{falta > 0 ? <span className={styles.falta} aria-label={countdownLabel ?? `espere ${falta} s`}>{falta}</span> : null}</>, principal: true, parado: falta > 0, aoClicar: confirmar })}
    </>,
    pending: () => <span className={styles.texto}>{espera}{pendingLabel}</span>,
    done: () => <><span className={styles.texto}>{desfazendo ? espera : <Check size={16} {...traco} className={styles.certo} />}{desfazendo ? undoingLabel : doneLabel}</span>{onUndo && !desfazendo ? botao("cancelar", { texto: undoLabel, principal: true, aoClicar: desfazer }) : null}</>,
    error: () => <><span className={styles.texto}><CircleAlert size={16} {...traco} className={styles.errado} />{errorLabel}</span>{botao("cancelar", { texto: retryLabel, principal: true, aoClicar: confirmar })}</>,
  }[estado]();
  const dito = { idle: aviso, confirming: prompt, pending: pendingLabel, done: desfazendo ? undoingLabel : `${doneLabel}.${onUndo ? ` ${undoLabel} está disponível.` : ""}`, error: errorLabel }[estado];
  return (
    <div
      ref={raiz} tabIndex={-1} className={juntar(styles.caixa, className)} data-state={estado}
      onFocus={() => { dentro.current = true; }} onBlur={event => { if (event.relatedTarget) dentro.current = raiz.current!.contains(event.relatedTarget); }}
      onKeyDown={event => { if (event.key === "Escape" && estado === "confirming") { event.stopPropagation(); desistir(); } }}
    >
      <Troca chave={estado + desfazendo}><span className={styles.face}>{face}</span></Troca>
      <span role="status" className={leitor.srOnly}>{dito}</span>
    </div>
  );
});

export default ConfirmMorph;
