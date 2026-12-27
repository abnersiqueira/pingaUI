"use client";

import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { useAction } from "../../ganchos/useAction";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { BotaoDeFaces, faceDeErro, faceDeEspera } from "../../pecas/BotaoDeFaces";
import { mensagemDaFalha } from "../../pecas/falha";
import type { ButtonProps } from "../button/Button";

export interface ActionSwapState {
  id: string;
  label: string;
  /** À direita do texto. */
  icon?: ReactNode;
  /** Peso visual neste estado; sem ele, vale o do botão. */
  variant?: ButtonProps["variant"];
  /** Texto enquanto a ação que leva a este estado roda. */
  pendingLabel?: string;
  /** Passa sozinho ao próximo estado depois deste tempo. Até lá, o clique é ignorado. */
  holdMs?: number;
}

export interface ActionSwapProps
  extends Omit<ButtonProps, "children" | "value" | "defaultValue" | "type" | "loading" | "asChild" | "showSpinner" | "onClick" | "onError"> {
  /** Em ordem; cada clique vai ao próximo, e o último volta ao primeiro. */
  states: [ActionSwapState, ActionSwapState, ...ActionSwapState[]];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Roda antes da troca. Se lançar, o botão fica no estado atual e oferece nova tentativa. */
  onAction?: (next: ActionSwapState, current: ActionSwapState) => void | Promise<void>;
  onError?: (error: unknown) => void;
  pendingLabel?: string;
  errorLabel?: string;
  failureMessage?: string;
  reserveWidth?: boolean;
}

// Os prefixos evitam choque com a face de erro.
const chave = (state: ActionSwapState) => `estado:${state.id}`;
const chaveDeEspera = (state?: ActionSwapState) => `pending:${state?.id}`;

export const ActionSwap = forwardRef<HTMLButtonElement, ActionSwapProps>(function ActionSwap(
  { states, value, defaultValue, onValueChange, onAction, onError, variant, reserveWidth = false, pendingLabel = "Aguarde…",
    errorLabel = "Tentar de novo", failureMessage = "Não foi possível concluir. Tente de novo.", "aria-label": ariaLabel, ...props }, ref,
) {
  const [internal, setInternal] = useState(defaultValue);
  const [target, setTarget] = useState<ActionSwapState>();
  const id = value ?? internal;
  const current = states.find(s => s.id === id) ?? states[0];
  const next = states[(states.indexOf(current) + 1) % states.length]!;

  const commit = (state: ActionSwapState) => { setInternal(state.id); onValueChange?.(state.id); };
  // A ação e o temporizador terminam depois: usam a troca do último desenho.
  const latest = useRef({ commit, next });
  useIsoLayoutEffect(() => { latest.current = { commit, next }; });
  const { status, error, busy, run, reset } = useAction({
    // Sem volta automática, o gancho ainda ignora o segundo clique de um duplo clique, que desfaria a troca.
    resetAfterMs: 0,
    onError,
    onAction: async () => {
      setTarget(next);
      await onAction?.(next, current);
      latest.current.commit(next);
    },
  });
  const { holdMs } = current;
  useEffect(() => {
    if (!holdMs || busy) return;
    const timer = setTimeout(() => { latest.current.commit(latest.current.next); reset(); }, holdMs);
    return () => clearTimeout(timer);
  }, [holdMs, current.id, busy, reset]);

  // O valor mudou por fora: a falha era de uma troca que já não vale. Só current.id dispara; status apagaria a falha ao nascer.
  useEffect(() => { if (status === "error") reset(); }, [current.id]);

  const waiting = target?.pendingLabel ?? pendingLabel;
  const face = busy ? chaveDeEspera(target) : status === "error" ? "error" : chave(current);
  const text = busy ? waiting : status === "error" ? errorLabel : current.label;
  return (
    <BotaoDeFaces
      {...props}
      ref={ref} variant={current.variant ?? variant} reserveWidth={reserveWidth} status={status} busy={busy} atual={face}
      // O nome começa pelo texto visível (WCAG 2.5.3).
      aria-label={ariaLabel && `${text} ${ariaLabel}`}
      data-value={current.id}
      anuncio={busy ? waiting : status === "error" ? mensagemDaFalha(error, failureMessage) : status === "success" && current.id === target?.id ? current.label : ""}
      aria-disabled={Boolean(holdMs)}
      faces={[
        ...states.map(s => ({ key: chave(s), label: s.label, icon: s.icon })),
        // Uma espera por estado, para reserveWidth contar todas.
        ...states.map(s => ({ ...faceDeEspera(s.pendingLabel ?? pendingLabel, busy && s.id === target?.id), key: chaveDeEspera(s) })),
        faceDeErro(errorLabel),
      ]}
      onClick={() => { if (!holdMs) run(); }}
    />
  );
});
